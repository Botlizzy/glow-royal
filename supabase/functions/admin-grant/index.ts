import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-supabase-api-version","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
const enc=new TextEncoder();
const b64url=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
const unb64url=(value:string)=>{const raw=atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0));};
const equalText=(a:string,b:string)=>{const aa=enc.encode(a),bb=enc.encode(b);let diff=aa.length^bb.length;for(let i=0;i<Math.max(aa.length,bb.length);i++)diff|=(aa[i]||0)^(bb[i]||0);return diff===0;};
async function hashPassword(password:string,salt?:Uint8Array){const actualSalt=salt||crypto.getRandomValues(new Uint8Array(16));const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:actualSalt,iterations:210000,hash:"SHA-256"},material,256);return{salt:b64url(actualSalt),hash:b64url(new Uint8Array(bits))};}
async function passwordMatches(password:string,record:{password_salt:string;password_hash:string}){const result=await hashPassword(password,unb64url(record.password_salt));return equalText(result.hash,record.password_hash);}
async function issueSession(serviceKey:string,userId:string,updatedAt:string){const payload=b64url(enc.encode(JSON.stringify({sub:userId,exp:Date.now()+30*24*60*60*1000,cv:updatedAt})));const key=await crypto.subtle.importKey("raw",enc.encode(serviceKey),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const signature=await crypto.subtle.sign("HMAC",key,enc.encode(payload));return payload+"."+b64url(new Uint8Array(signature));}
async function readAdminSession(token:string,serviceKey:string,userId:string){try{const [payload,signature]=token.split(".");if(!payload||!signature)return null;const key=await crypto.subtle.importKey("raw",enc.encode(serviceKey),{name:"HMAC",hash:"SHA-256"},false,["verify"]);if(!await crypto.subtle.verify("HMAC",key,unb64url(signature),enc.encode(payload)))return null;const data=JSON.parse(new TextDecoder().decode(unb64url(payload)));if(data.sub!==userId||!Number.isFinite(data.exp)||data.exp<Date.now())return null;return data;}catch{return null;}}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")||"";
  const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||"";
  if(!url||!serviceKey)return reply({error:"Server database credentials are unavailable."},503);
  const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  // Admin-console authentication is handled by the password-verified HMAC session below.
  // Player access checks expose only the requesting UID's own feature flags.
  const userId="glow-admin-console",body=await req.json(),action=String(body.action||"grant");
  if(action==="check-access"){
   const playerUid=String(body.playerUid||"").trim();
   if(!/^[0-9]{1,20}$/.test(playerUid))return reply({error:"Invalid player UID."},400);
   // Glow Royale player profiles currently use a local UID identity rather than Supabase Auth.
   // Resolve the UID directly; return only feature booleans, never the access row or admin data.
   const {data,error}=await admin.from("glow_combat_access").select("sh_enabled,dp_enabled,royal420_enabled,nr_enabled,ak_enabled,expires_at").eq("player_uid",playerUid).maybeSingle();
   if(error)return reply({error:"Could not verify player tool access."},500);
   const valid=!!data&&(!data.expires_at||new Date(data.expires_at).getTime()>Date.now());
   return reply({ok:true,serverNow:new Date().toISOString(),expiresAt:data?.expires_at||null,access:{sh:valid&&data.sh_enabled===true,dp:valid&&data.dp_enabled===true,royal420:valid&&data.royal420_enabled===true,nr:valid&&data.nr_enabled===true,ak:valid&&data.ak_enabled===true}});
  }
  if(action==="check-account-status"){
   const playerUid=String(body.playerUid||"").trim(),authorization=req.headers.get("Authorization")||"",accessToken=authorization.startsWith("Bearer ")?authorization.slice(7).trim():"";
   if(!/^[0-9]{1,20}$/.test(playerUid)||!accessToken)return reply({error:"A valid signed-in player session is required."},401);
   // Verify the signed JWT locally, then load the authoritative Auth user by its verified subject.
   // This avoids the session-dependent /auth/v1/user lookup that can reject valid anonymous guest sessions.
   const {data:claimsData,error:claimsError}=await admin.auth.getClaims(accessToken);
   const verifiedUserId=String(claimsData?.claims?.sub||"");
   if(claimsError||!verifiedUserId)return reply({error:"Player session could not be verified."},401);
   const {data:authData,error:authError}=await admin.auth.admin.getUserById(verifiedUserId);
   if(authError||!authData?.user||authData.user.id!==verifiedUserId)return reply({error:"Player account could not be verified."},401);
   const {data:profile,error:profileError}=await admin.from("glow_profiles").select("player_uid").eq("id",verifiedUserId).maybeSingle();
   if(profileError||!profile||profile.player_uid!==playerUid)return reply({error:"Player UID does not match this signed-in account."},403);
   const {data:restriction,error:restrictionError}=await admin.from("glow_account_moderation").select("status,reason,expires_at").eq("player_uid",playerUid).maybeSingle();
   if(restrictionError)return reply({error:"Could not verify account status."},500);
   if(restriction?.expires_at&&new Date(restriction.expires_at).getTime()<=Date.now()){const {error:expiryError}=await admin.from("glow_account_moderation").delete().eq("player_uid",playerUid);if(expiryError)return reply({error:"Could not clear expired account restriction."},500);return reply({ok:true,status:"active",reason:"",expiresAt:null});}
   return reply({ok:true,status:restriction?.status||"active",reason:restriction?.reason||"",expiresAt:restriction?.expires_at||null});
  }
  const bootstrapPassword=Deno.env.get("GLOW_ADMIN_PASSWORD")||"";
  const {data:saved,error:readError}=await admin.from("glow_admin_credentials").select("password_salt,password_hash,updated_at").eq("id",true).maybeSingle();
  if(readError)return reply({error:"Could not read admin credentials."},500);
  if(action==="status")return reply({ok:true,configured:!!saved||bootstrapPassword.length>=10,adminUsername:"elizzy"});
  if(action==="login"){
   if(String(body.username||"").trim()!=="elizzy")return reply({error:"Admin login failed."},403);
   const password=String(body.password||"");
   if(password.length<10||password.length>128)return reply({error:"Admin login failed."},403);
   let record=saved;
   if(!record){
    if(bootstrapPassword.length<10)return reply({error:"Admin password has not been configured. Add GLOW_ADMIN_PASSWORD in Supabase Edge Function Secrets first."},503);
    if(!equalText(password,bootstrapPassword))return reply({error:"Admin login failed."},403);
    const initial=await hashPassword(password);
    const {error:insertError}=await admin.from("glow_admin_credentials").upsert({id:true,password_salt:initial.salt,password_hash:initial.hash,updated_at:new Date().toISOString()},{onConflict:"id",ignoreDuplicates:true});
    if(insertError)return reply({error:"Could not initialize admin credentials."},500);
    const {data:fresh,error:freshError}=await admin.from("glow_admin_credentials").select("password_salt,password_hash,updated_at").eq("id",true).single();
    if(freshError||!fresh)return reply({error:"Could not initialize admin credentials."},500);
    record=fresh;
   }
   if(!await passwordMatches(password,record)){
    // Secure recovery: the server-only bootstrap secret may replace an unknown
    // saved hash, but only after an exact constant-time match during login.
    if(!bootstrapPassword||!equalText(password,bootstrapPassword))return reply({error:"Admin login failed."},403);
    const recovered=await hashPassword(password),recoveredAt=new Date().toISOString();
    const {error:recoveryError}=await admin.from("glow_admin_credentials").update({password_salt:recovered.salt,password_hash:recovered.hash,updated_at:recoveredAt}).eq("id",true);
    if(recoveryError)return reply({error:"Admin password recovery failed. Try again."},500);
    const {data:recoveredRecord,error:recoveredReadError}=await admin.from("glow_admin_credentials").select("password_salt,password_hash,updated_at").eq("id",true).single();
    if(recoveredReadError||!recoveredRecord)return reply({error:"Admin password recovery could not be verified. Try again."},500);
    record=recoveredRecord;
   }
   return reply({ok:true,adminSession:await issueSession(serviceKey,userId,record.updated_at),expiresInDays:30});
  }
  const adminSession=String(body.adminSession||"");
  const session=await readAdminSession(adminSession,serviceKey,userId);
  if(!session)return reply({error:"Admin session expired. Sign in again."},401);
  if(!saved||session.cv!==saved.updated_at)return reply({error:"Admin session was revoked. Sign in again."},401);
  if(action==="verify")return reply({ok:true,expiresInDays:30});
  if(action==="user-list"){
   const {data:profiles,error:profilesError}=await admin.from("glow_profiles").select("player_uid,player_name,created_at").order("created_at",{ascending:false}).limit(500);
   if(profilesError)return reply({error:"Could not load registered players."},500);
   const uids=(profiles||[]).map((profile:any)=>profile.player_uid).filter(Boolean);let restrictions:any[]=[];
   if(uids.length){const {data,error}=await admin.from("glow_account_moderation").select("player_uid,status,reason,expires_at").in("player_uid",uids);if(error)return reply({error:"Could not load player moderation status."},500);restrictions=data||[];}
   const byUid=new Map(restrictions.map((entry:any)=>[entry.player_uid,entry]));
   const entries=(profiles||[]).map((profile:any)=>{const restriction=byUid.get(profile.player_uid),expired=!!restriction?.expires_at&&new Date(restriction.expires_at).getTime()<=Date.now();return{player_uid:profile.player_uid,player_name:profile.player_name,created_at:profile.created_at,status:expired?"active":restriction?.status||"active",reason:expired?"":restriction?.reason||"",expires_at:expired?null:restriction?.expires_at||null};});
   // Return compatible aliases so older and newer lobby clients render the same
   // authoritative profile list instead of incorrectly displaying an empty state.
   return reply({ok:true,entries,players:entries,total:entries.length,source:"glow_profiles"});
  }
  if(action==="user-password-reset"){
   const playerUid=String(body.playerUid||"").trim(),temporaryPassword=String(body.temporaryPassword||"");
   if(!/^[0-9]{1,20}$/.test(playerUid)||temporaryPassword.length<20||temporaryPassword.length>128)return reply({error:"A valid player UID and generated temporary password are required."},400);
   const {data:profile,error:profileError}=await admin.from("glow_profiles").select("id,player_uid,player_name").eq("player_uid",playerUid).maybeSingle();
   if(profileError||!profile?.id)return reply({error:"Registered player account was not found."},404);
   const {data:authData,error:authError}=await admin.auth.admin.getUserById(profile.id);
   if(authError||!authData?.user)return reply({error:"This player has no recoverable sign-in account. The password was not changed."},404);
   const {error:updateError}=await admin.auth.admin.updateUserById(profile.id,{password:temporaryPassword});
   if(updateError){console.error("Admin player password reset failed:",updateError.message);return reply({error:"Supabase could not update this player's password. The old password is unchanged."},400);}
   return reply({ok:true,player:{uid:profile.player_uid,name:profile.player_name},message:"Temporary password set successfully."});
  }
  if(action==="rank-grant"||action==="rank-set"){
   const playerUid=String(body.playerUid||"").trim(),mode=String(body.mode||""),requestedTier=String(body.tier||"").toUpperCase(),amount=Number(body.amount);
   const tiers=[{name:"BRONZE",min:0},{name:"SILVER",min:100},{name:"GOLD",min:250},{name:"PLATINUM",min:450},{name:"DIAMOND",min:700},{name:"ELITE",min:1000},{name:"MASTER",min:1400},{name:"HEROIC",min:1800},{name:"GRANDMASTER",min:2400},{name:"GRANDMASTER 1 STAR",min:2800},{name:"GRANDMASTER 2 STAR",min:3200},{name:"GRANDMASTER 3 STAR",min:3600},{name:"GRANDMASTER 4 STAR",min:4000},{name:"GRANDMASTER 5 STAR",min:4400}];
   if(!/^[0-9]{1,20}$/.test(playerUid)||!["lone","clash","royale"].includes(mode)||(action==="rank-set"&&!tiers.some(t=>t.name===requestedTier))||(action==="rank-grant"&&(!Number.isSafeInteger(amount)||amount<1||amount>100000)))return reply({error:"Enter a valid player UID, rank mode and rank selection."},400);
   const {data:profile,error:profileError}=await admin.from("glow_profiles").select("player_uid,player_name,rankings").eq("player_uid",playerUid).maybeSingle();
   if(profileError){console.error("Rank profile lookup failed:",profileError.message,profileError.code);return reply({error:"Could not look up that player: "+profileError.message},500);}
   if(!profile)return reply({error:"Registered player was not found for that UID."},404);
   const rankings=profile.rankings&&typeof profile.rankings==="object"?{...profile.rankings}:{};
   const current=Math.max(0,Number(rankings[mode])||0),total=action==="rank-set"?tiers.find(t=>t.name===requestedTier).min:Math.min(100000000,current+amount);rankings[mode]=total;
   const {data:saved,error:updateError}=await admin.from("glow_profiles").update({rankings}).eq("player_uid",playerUid).select("player_uid,rankings").maybeSingle();
   if(updateError){console.error("Rank points database update failed:",updateError.message,updateError.code,updateError.details);return reply({error:"Could not save rank points: "+updateError.message},500);}
   if(!saved)return reply({error:"Rank update matched no player row. Refresh the UID and try again."},409);
   let tier="BRONZE";for(const item of tiers)if(total>=item.min)tier=item.name;
   const modeLabel={lone:"LONE OPERATIVE",clash:"TEAM CLASH",royale:"FRONTIER ROYALE"}[mode];
   return reply({ok:true,playerUid,playerName:profile.player_name,mode,modeLabel,added:Math.max(0,total-current),total,tier});
  }
  if(action==="user-moderate"){
   const playerUid=String(body.playerUid||"").trim(),status=String(body.status||""),reason=String(body.reason||"").trim().slice(0,180),duration=String(body.duration||"permanent");
   if(!/^[0-9]{1,20}$/.test(playerUid)||!["active","banned","suspended"].includes(status))return reply({error:"Choose a valid player UID and account status."},400);
   const {data:profile,error:profileError}=await admin.from("glow_profiles").select("player_uid").eq("player_uid",playerUid).maybeSingle();
   if(profileError||!profile)return reply({error:"Registered player was not found."},404);
   if(status==="active"){const {error}=await admin.from("glow_account_moderation").delete().eq("player_uid",playerUid);if(error)return reply({error:"Could not lift the account restriction."},500);}
   else{const durationMs:Record<string,number|null>={"1d":86400000,"2d":172800000,"3d":259200000,"7d":604800000,"permanent":null};if(status==="banned"&&!Object.prototype.hasOwnProperty.call(durationMs,duration))return reply({error:"Choose a valid ban duration."},400);const expiresAt=status==="banned"&&durationMs[duration]!==null?new Date(Date.now()+durationMs[duration]!).toISOString():null;const {error}=await admin.from("glow_account_moderation").upsert({player_uid:playerUid,status,reason,expires_at:expiresAt,updated_at:new Date().toISOString(),updated_by:"admin"},{onConflict:"player_uid"});if(error)return reply({error:"Could not update account restriction."},500);}
   const {data:updated}=await admin.from("glow_account_moderation").select("expires_at").eq("player_uid",playerUid).maybeSingle();
   return reply({ok:true,playerUid,status,reason,expiresAt:status==="active"?null:updated?.expires_at||null});
  }
  if(action==="access-list"){
   const {data,error}=await admin.from("glow_combat_access").select("player_uid,sh_enabled,dp_enabled,royal420_enabled,nr_enabled,ak_enabled,granted_at,expires_at").order("granted_at",{ascending:false}).limit(100);
   if(error)return reply({error:"Could not load tool access list."},500);
   return reply({ok:true,entries:data||[]});
  }
  if(action==="access-grant"){
   const playerUid=String(body.playerUid||"").trim(),shEnabled=body.shEnabled===true,dpEnabled=body.dpEnabled===true,royal420Enabled=body.royal420Enabled===true,nrEnabled=body.nrEnabled===true,akEnabled=body.akEnabled===true,duration=String(body.duration||"permanent");
   if(!/^[0-9]{1,20}$/.test(playerUid)||(!shEnabled&&!dpEnabled&&!royal420Enabled&&!nrEnabled&&!akEnabled))return reply({error:"Enter a valid UID and select at least one permission."},400);
   const durationMs={"1m":60000,"5m":300000,"10m":600000,"1h":3600000,"2h":7200000,"1d":86400000,"2d":172800000,"permanent":null};
   let lifetimeMs=durationMs[duration];
   if(duration==="custom"){const amount=Number(body.customAmount),unit=String(body.customUnit||"");const multiplier={minutes:60000,hours:3600000,days:86400000}[unit];if(!Number.isSafeInteger(amount)||amount<1||amount>525600||!multiplier)return reply({error:"Choose a valid custom duration (1 to 525600 minutes, or equivalent hours/days)."},400);lifetimeMs=amount*multiplier;}
   else if(!Object.prototype.hasOwnProperty.call(durationMs,duration))return reply({error:"Choose a valid access duration."},400);
   const expiresAt=lifetimeMs===null?null:new Date(Date.now()+lifetimeMs).toISOString();
   const {data,error}=await admin.from("glow_combat_access").upsert({player_uid:playerUid,sh_enabled:shEnabled,dp_enabled:dpEnabled,royal420_enabled:royal420Enabled,nr_enabled:nrEnabled,ak_enabled:akEnabled,expires_at:expiresAt,granted_by:"admin",granted_at:new Date().toISOString()},{onConflict:"player_uid"}).select("player_uid,sh_enabled,dp_enabled,royal420_enabled,nr_enabled,ak_enabled,expires_at").single();
   if(error)return reply({error:"Could not grant tool access."},500);
   return reply({ok:true,entry:data});
  }
  if(action==="access-revoke"){
   const playerUid=String(body.playerUid||"").trim();
   if(!/^[0-9]{1,20}$/.test(playerUid))return reply({error:"Invalid player UID."},400);
   const {error}=await admin.from("glow_combat_access").delete().eq("player_uid",playerUid);
   if(error)return reply({error:"Could not revoke tool access."},500);
   return reply({ok:true,playerUid});
  }
  if(action==="change-password"){
   const currentPassword=String(body.currentPassword||""),newPassword=String(body.newPassword||""),confirmPassword=String(body.confirmPassword||"");
   if(newPassword.length<10||newPassword.length>128)return reply({error:"New password must be at least 10 characters."},400);
   if(!equalText(newPassword,confirmPassword))return reply({error:"New passwords do not match."},400);
   if(!await passwordMatches(currentPassword,saved))return reply({error:"Current password is incorrect."},403);
   const next=await hashPassword(newPassword),updatedAt=new Date().toISOString();
   const {error:updateError}=await admin.from("glow_admin_credentials").update({password_salt:next.salt,password_hash:next.hash,updated_at:updatedAt}).eq("id",true);
   if(updateError)return reply({error:"Password change failed. Try again."},500);
   const {data:changed,error:changeReadError}=await admin.from("glow_admin_credentials").select("updated_at").eq("id",true).single();
   if(changeReadError||!changed)return reply({error:"Password changed, but session renewal failed. Sign in again."},500);
   return reply({ok:true,adminSession:await issueSession(serviceKey,userId,changed.updated_at),message:"Admin password updated."});
  }
  if(action!=="grant")return reply({error:"Unknown admin action."},400);
  const player=String(body.player||"").trim(),currency=String(body.currency||""),amount=Number(body.amount);
  if(!player||player.length>64||!Number.isSafeInteger(amount)||amount<1||amount>100000||!["coins","diamonds","tokens"].includes(currency))return reply({error:"Enter a valid player UID/name, currency, and amount (1–100000)."},400);
  const {data,error}=await admin.rpc("glow_admin_grant_currency",{p_player:player,p_currency:currency,p_amount:amount,p_reason:"Admin panel grant"});
  if(error){const status=error.message.toLowerCase().includes("not found")?404:400;return reply({error:error.message},status);}
  const result=Array.isArray(data)?data[0]:data;
  if(!result||!result.player_uid)return reply({error:"Database did not return the updated wallet."},500);
  return reply({ok:true,player:result,transactionRecorded:true});
 }catch(error){console.error("admin-grant error",error);return reply({error:"Admin request could not be completed. Try again."},500);}
});
