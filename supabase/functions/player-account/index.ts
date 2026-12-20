import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
      JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || "";
    const publicKey = Deno.env.get("SUPABASE_ANON_KEY") ||
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
    if (!url || !serviceKey) return reply({ error: "Account service is not configured." }, 503);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();
    const action = String(body.action || "");

    if (action === "set-password") {
      const authorization = req.headers.get("Authorization") || "";
      const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
      if (!token) return reply({ error: "Sign in to the account before creating its password." }, 401);

      // Verify the signed access token without requiring an Auth session lookup.
      // Anonymous player sessions can return session_not_found from auth.getUser(token)
      // even when their signed JWT is still valid. getClaims verifies the JWT signature
      // locally for this project's asymmetric signing keys.
      const { data: claimsData, error: claimsError } = await admin.auth.getClaims(token);
      const userId = claimsData?.claims?.sub;
      if (claimsError || typeof userId !== "string" || !userId) {
        console.warn("Player password token verification failed:", claimsError?.message || "Missing subject claim");
        return reply({ error: "Your player session could not be verified. Sign in again, then retry." }, 401);
      }

      // Fetch the current Auth user record using the verified subject, not user-editable JWT metadata.
      const { data: authData, error: authError } = await admin.auth.admin.getUserById(userId);
      if (authError || !authData?.user) {
        console.warn("Player password account lookup failed:", authError?.message || "User not found");
        return reply({ error: "Your player account could not be found. Sign in again." }, 401);
      }

      const password = String(body.password || "");
      if (password.length < 10 || password.length > 128) {
        return reply({ error: "Use a password between 10 and 128 characters." }, 400);
      }

      const { data: profile, error: profileError } = await admin
        .from("glow_profiles").select("player_uid").eq("id", authData.user.id).maybeSingle();
      if (profileError || !profile?.player_uid) {
        console.warn("Player password profile lookup failed:", profileError?.message || "Profile not found");
        return reply({ error: "Your player profile could not be found." }, 404);
      }

      const syntheticEmail = String(profile.player_uid) + "@accounts.glowroyale.invalid";
      const { error: updateError } = await admin.auth.admin.updateUserById(authData.user.id, {
        email: syntheticEmail,
        email_confirm: true,
        password,
        user_metadata: { ...(authData.user.user_metadata || {}), glow_player_uid: profile.player_uid },
      });
      if (updateError) {
        console.error("Player password update failed:", updateError.message);
        return reply({ error: "Could not save this password. Check that password sign-in is enabled, then try again." }, 400);
      }
      return reply({ ok: true, playerUid: profile.player_uid, message: "Password created. Use your UID and password on another device." });
    }

    if (action === "login") {
      if (!publicKey) return reply({ error: "Player login is not configured. Contact the game administrator." }, 503);
      const playerUid = String(body.playerUid || "").trim();
      const password = String(body.password || "");
      if (!/^[0-9]{1,20}$/.test(playerUid) || password.length < 1 || password.length > 128) {
        return reply({ error: "Invalid UID or password." }, 400);
      }

      const publicClient = createClient(url, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await publicClient.auth.signInWithPassword({
        email: playerUid + "@accounts.glowroyale.invalid",
        password,
      });
      if (error || !data?.session || !data?.user) return reply({ error: "UID or password is incorrect." }, 401);

      const { data: profile, error: profileError } = await admin
        .from("glow_profiles").select("player_uid,player_name").eq("id", data.user.id).maybeSingle();
      if (profileError || !profile || profile.player_uid !== playerUid) {
        await publicClient.auth.signOut();
        return reply({ error: "UID or password is incorrect." }, 401);
      }
      return reply({
        ok: true,
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        },
        player: { uid: profile.player_uid, name: profile.player_name },
      });
    }

    return reply({ error: "Unknown account action." }, 400);
  } catch (error) {
    console.error("player-account error:", error);
    return reply({ error: "The account request could not be completed. Try again." }, 500);
  }
});
