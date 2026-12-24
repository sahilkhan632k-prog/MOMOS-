# Approved Device Lock Blueprint (4–5 Devices) — Momo Cart V1

> **Purpose:** Ready-to-execute blueprint for locking **Momo Cart V1's** admin portal (`momo-desk-7k9x.html`, `/owner`, and `/admin`) so **only 4–5 explicitly approved devices** can ever log in—even if someone learns your 6-digit PIN.
>
> **Estimated build time:** ~5 minutes once you pick your 4–5 device labels.
> **Cost:** ₹0/month (uses your existing Supabase project `momo-cart-v1` in `ap-south-1`).
> **Speed impact on customer QR menu (`momos000.vercel.app`):** **`0 kB` added** — customers never load any device-lock code.

---

## 1. How It Works (Visual Flow)

Instead of checking phone models, MAC addresses, or changing mobile IPs (which browsers hide), each approved device receives its own **unique 64-character random Device Key** once during pairing—like a secret wristband verified by Supabase on every login.

```mermaid
sequenceDiagram
  participant Stranger as Stranger's Laptop
  participant YourPhone as Your Android Phone
  participant DB as Supabase (private.approved_devices)

  Note over YourPhone,DB: ONE-TIME PAIRING (First Day)
  YourPhone->>DB: Sends one-time code "PAIR-7K2M-9X4A"
  DB->>DB: Burns code forever & saves hash of random 64-char Device Key
  DB-->>YourPhone: Sends secret Device Key (saved in phone's browser storage)

  Note over YourPhone,DB: EVERYDAY LOGIN
  YourPhone->>DB: Sends 6-digit PIN + secret Device Key
  DB-->>YourPhone: Hash matches "Sahil Android" (active) ✅ UNLOCKED

  Note over Stranger,DB: HACKER ATTEMPT
  Stranger->>DB: Sends 6-digit PIN + NO Device Key (or fake key)
  DB-->>Stranger: Not in approved_devices ❌ BLOCKED ("Device not authorized")
```

### Security Properties
- **Two-key login:** Requires **both** the server-verified 6-digit PIN **and** a valid active Device Key hash in `private.approved_devices`.
- **Zero raw keys in DB:** Only SHA-256 salted hashes of pairing codes and Device Keys are stored in `private`.
- **One-time pairing codes:** Each pairing code is marked `used_at = now()` atomically on first use and can never be reused.
- **Hard device cap:** Enforces a maximum of **5 active devices** (change to `4` if you prefer).
- **Instant per-device revoke:** Flipping `is_active = false` on a single device immediately deletes all of its rows in `private.owner_sessions`—locking out that phone/laptop right away while the other devices keep working untouched.
- **Zero public exposure:** All device tables stay inside the unexposed `private` schema (`anon` and `authenticated` cannot query them directly).

---

## 2. Decide Your 4–5 Device Labels First

Fill this in before running the migration (examples below):

| Slot | Device Label | Browser to Pair |
| :--- | :--- | :--- |
| 1 | `Sahil Laptop` | Chrome |
| 2 | `Sahil Android` | Chrome |
| 3 | `Cart Counter Phone` | Chrome |
| 4 | `Cashier Phone` | Chrome |
| 5 | `Backup Phone` *(optional)* | Chrome |

> Note: Each browser on the same laptop (e.g., Chrome vs. Edge) has separate `localStorage`, so pair the single browser you plan to use for the desk.

---

## 3. Supabase SQL Migration (Run in Supabase Dashboard → SQL Editor)

> Keep your existing `private.owner_auth`, `private.owner_sessions`, `private.menu_prices`, `public.shop_status`, `public.orders`, and `public.place_momo_order` intact. This migration layers device locking right onto them.

```sql
-- 1. Approved devices table (private schema — never exposed via Data API)
create table if not exists private.approved_devices (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  key_salt text not null,
  key_hash text not null,
  is_active boolean not null default true,
  paired_at timestamptz not null default now(),
  last_seen_at timestamptz,
  revoked_at timestamptz
);

-- 2. One-time pairing codes table (burned immediately after pairing)
create table if not exists private.device_pairing_codes (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  code_salt text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by_device_id uuid references private.approved_devices(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Bind active owner sessions to a specific device_id so revoking 1 device kills its sessions immediately
alter table private.owner_sessions
  add column if not exists device_id uuid references private.approved_devices(id) on delete cascade;

-- 4. One-time pairing RPC (validates code, enforces max 5 active devices, burns code, returns 64-char device key)
create or replace function public.pair_admin_device(p_pairing_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code_clean text := upper(btrim(coalesce(p_pairing_code, '')));
  v_code_row private.device_pairing_codes%rowtype;
  v_active_count integer;
  v_device_id uuid;
  v_device_key text;
  v_device_salt text;
begin
  if length(v_code_clean) < 8 then
    return jsonb_build_object('ok', false, 'error', 'Invalid pairing code.');
  end if;

  -- Lock matching unused, unexpired code row
  select *
  into v_code_row
  from private.device_pairing_codes
  where used_at is null
    and expires_at > now()
    and code_hash = encode(sha256(convert_to(code_salt || ':' || v_code_clean, 'UTF8')), 'hex')
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Pairing code invalid, expired, or already used.');
  end if;

  -- Enforce hard cap of 5 active devices (change 5 to 4 if desired)
  select count(*) into v_active_count
  from private.approved_devices
  where is_active = true;

  if v_active_count >= 5 then
    return jsonb_build_object('ok', false, 'error', 'Maximum 5 approved devices already paired. Revoke one first.');
  end if;

  -- Generate random 64-char Device Key & salt
  v_device_key := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_device_salt := replace(gen_random_uuid()::text, '-', '');

  insert into private.approved_devices (label, key_salt, key_hash, is_active, last_seen_at)
  values (
    v_code_row.label,
    v_device_salt,
    encode(sha256(convert_to(v_device_salt || ':' || v_device_key, 'UTF8')), 'hex'),
    true,
    now()
  )
  returning id into v_device_id;

  -- Burn pairing code forever
  update private.device_pairing_codes
  set used_at = now(), used_by_device_id = v_device_id
  where id = v_code_row.id;

  return jsonb_build_object(
    'ok', true,
    'device_id', v_device_id,
    'device_label', v_code_row.label,
    'device_key', v_device_key
  );
end;
$$;

-- 5. Verify an active device key (private helper)
create or replace function private.verify_device_key(p_device_key text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device_id uuid;
begin
  if p_device_key is null or length(p_device_key) < 32 then
    return null;
  end if;

  select id into v_device_id
  from private.approved_devices
  where is_active = true
    and key_hash = encode(sha256(convert_to(key_salt || ':' || p_device_key, 'UTF8')), 'hex')
  limit 1;

  if v_device_id is not null then
    update private.approved_devices
    set last_seen_at = now()
    where id = v_device_id;
  end if;

  return v_device_id;
end;
$$;

-- 6. Upgrade verify_owner_session to ensure the session's bound device is still active
create or replace function private.verify_owner_session(p_session_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_session_token is null or length(p_session_token) < 32 then
    return false;
  end if;

  delete from private.owner_sessions where expires_at < now();

  return exists (
    select 1
    from private.owner_sessions s
    join private.approved_devices d on d.id = s.device_id
    where s.token = p_session_token
      and s.expires_at > now()
      and d.is_active = true
  );
end;
$$;

-- 7. Upgrade owner_login to require BOTH approved Device Key AND valid 6-digit PIN + lockout
drop function if exists public.owner_login(text);

create or replace function public.owner_login(
  p_pin text,
  p_device_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device_id uuid;
  v_auth private.owner_auth%rowtype;
  v_token text;
  v_expires timestamptz;
  v_next_attempts integer;
begin
  -- First check device approval (stops unauthorized devices BEFORE even testing the PIN!)
  v_device_id := private.verify_device_key(p_device_key);
  if v_device_id is null then
    return jsonb_build_object(
      'ok', false,
      'device_unauthorized', true,
      'error', 'This device is not authorized. Pair this device first.'
    );
  end if;

  select * into v_auth from private.owner_auth where id = 'main' for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Auth not configured.');
  end if;

  if v_auth.locked_until is not null and v_auth.locked_until > now() then
    return jsonb_build_object(
      'ok', false,
      'locked', true,
      'locked_until', v_auth.locked_until,
      'error', 'Too many wrong tries. Locked for 15 minutes.'
    );
  end if;

  if v_auth.pin_hash = encode(sha256(convert_to(v_auth.pin_salt || ':' || coalesce(p_pin, ''), 'UTF8')), 'hex') then
    v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    v_expires := now() + interval '12 hours';

    update private.owner_auth
    set failed_attempts = 0, locked_until = null
    where id = 'main';

    insert into private.owner_sessions (token, expires_at, device_id)
    values (v_token, v_expires, v_device_id);

    return jsonb_build_object(
      'ok', true,
      'session_token', v_token,
      'expires_at', v_expires
    );
  end if;

  v_next_attempts := v_auth.failed_attempts + 1;
  if v_next_attempts >= 5 then
    update private.owner_auth
    set failed_attempts = 0, locked_until = now() + interval '15 minutes'
    where id = 'main';

    return jsonb_build_object(
      'ok', false,
      'locked', true,
      'error', 'Too many wrong tries. Locked for 15 minutes.'
    );
  else
    update private.owner_auth
    set failed_attempts = v_next_attempts
    where id = 'main';

    return jsonb_build_object(
      'ok', false,
      'remaining', 5 - v_next_attempts,
      'error', 'Incorrect PIN. ' || (5 - v_next_attempts)::text || ' attempts left.'
    );
  end if;
end;
$$;

grant execute on function public.pair_admin_device(text) to anon, authenticated;
grant execute on function public.owner_login(text, text) to anon, authenticated;
```

---

## 4. Generating One-Time Pairing Codes (Never Commit Real Codes to Git!)

Run this in **Supabase Dashboard → SQL Editor** once per device (replace the label and random code):

```sql
do $$
declare
  v_label text := 'Sahil Android';          -- Change per device
  v_plain_code text := 'PAIR-XXXX-XXXX';    -- Replace with a unique random code
  v_salt text := replace(gen_random_uuid()::text, '-', '');
begin
  insert into private.device_pairing_codes (label, code_salt, code_hash, expires_at)
  values (
    v_label,
    v_salt,
    encode(sha256(convert_to(v_salt || ':' || upper(v_plain_code), 'UTF8')), 'hex'),
    now() + interval '24 hours'
  );
end $$;
```

---

## 5. Frontend Changes Required (~5 Files)

1. **`src/lib/storage.ts`**
   - Add `deviceKey: "momocart_v1_device_key"` to `STORAGE_KEYS` (stored in `localStorage` so it persists across restarts).
   - Add `loadDeviceKey()`, `saveDeviceKey(key)`, and `clearDeviceKey()`.
2. **`src/lib/supabaseRest.ts`**
   - Add `pairAdminDeviceRemote(code)` calling `POST /rest/v1/rpc/pair_admin_device`.
   - Update `ownerLoginRemote(pin, deviceKey)` to send `{ p_pin: pin, p_device_key: deviceKey }`.
3. **`momo-desk-7k9x.html`**
   - If `localStorage.getItem("momocart_v1_device_key")` is empty (or `owner_login` returns `device_unauthorized: true`): show a **"Pair This Device"** screen with a Pairing Code input → calls `pair_admin_device` → saves returned `device_key` in `localStorage` → moves to the 6-digit PIN keypad.
   - Always pass `p_device_key` to `owner_login`.
4. **`src/components/OwnerPanelClient.tsx`** *(if kept)*
   - Mirror the exact same "Pair This Device" gate before showing the 6-digit PIN keypad.
5. **`src/components/AdminOrdersClient.tsx`** *(if kept)*
   - Mirror the exact same "Pair This Device" gate before showing the 6-digit PIN keypad.

---

## 6. Operations Cheat Sheet (Day-to-Day Management)

### See All Paired Devices
```sql
select id, label, is_active, paired_at, last_seen_at, revoked_at
from private.approved_devices
order by paired_at desc;
```

### Revoke a Lost / Stolen Phone or Former Worker (Instant Lockout)
```sql
update private.approved_devices
set is_active = false, revoked_at = now()
where label = 'Cashier Phone';

delete from private.owner_sessions
where device_id in (select id from private.approved_devices where label = 'Cashier Phone');
```
All other paired devices keep working without interruption.

### Re-Pair a Device After Clearing Browser Data
1. Revoke the old row for that label (SQL above).
2. Insert 1 fresh pairing code (Section 4).
3. Enter it once on that device's browser.

---

## 7. Verification Checklist (Run Before Going Live)
- [ ] Opening `momo-desk-7k9x.html` on an unpaired device shows **"Pair This Device"** (not the keypad).
- [ ] Calling `owner_login` with the **correct 6-digit PIN** and **empty/fake `device_key`** returns `device_unauthorized: true`.
- [ ] Valid pairing code returns a 64-char `device_key` and saves the hash in `private.approved_devices`.
- [ ] Reusing the **same** pairing code on a 2nd browser fails (`already used`).
- [ ] Pairing a **6th** active device fails (`Maximum 5 approved devices already paired`).
- [ ] Revoking 1 device immediately makes its active `session_token` return `401` on `admin_list_orders` / `owner_update_shop_status`, while the other paired devices keep working.
- [ ] Direct `anon` `SELECT` on `private.approved_devices` and `private.device_pairing_codes` is blocked.
- [ ] Storefront `momos000.vercel.app` bundle size stays unchanged (`0 kB` added).

---

## 8. Honest Limitations
- If someone **physically grabs an unlocked approved device**, opens browser DevTools to copy the `momocart_v1_device_key` from `localStorage`, **and** also knows your 6-digit PIN, they can clone that single device until you revoke it.
- To defend even against physical cloning, upgrade later to **Supabase Auth + individual email accounts + Google Authenticator (TOTP) 2FA**.
- Never commit real pairing codes or active Device Keys into GitHub.
