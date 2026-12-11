export const clientContractIdentity='sercle.account.client.v1';
export const clientContractVersion='1.5.0';
export class ConsumerError extends Error{constructor(code){super('Account operation could not be completed');this.name='ConsumerError';this.code=code;}}
const operations=Object.freeze({getSessionState:'session',getCurrentAccount:'account',getCurrentProfile:'profile',createProfile:'create-profile',updateProfile:'update-profile',signOut:'sign-out',requestDeactivation:'deactivate',requestDeletion:'request-delete',getDeletionStatus:'deletion-status',getAgeEligibility:'age',declareAge:'declare-age',signOutEverywhere:'sign-out-everywhere'});
const safeErrorCodes=new Set(['HANDLE_INVALID','HANDLE_UNAVAILABLE','PROFILE_NOT_FOUND','AUTHENTICATION_FAILED','SESSION_INVALID','ACCOUNT_DEACTIVATED','AUTHORITY_UNAVAILABLE','CONFLICT','PROFILE_INVALID','REAUTHENTICATION_REQUIRED','INVALID_REQUEST','CSRF_REJECTED','ORIGIN_REJECTED','BODY_LIMIT','RATE_LIMIT','METHOD_NOT_ALLOWED','AGE_INVALID','AGE_REQUIRED','AGE_INELIGIBLE','MFA_REQUIRED']);
function safe(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw new ConsumerError('AUTHORITY_UNAVAILABLE');
  const allowed=new Set(['state','account','account_id','principal_id','profile_id','handle','displayName','avatar','revision','created_at','updated_at','signedOut','sessionsEnded','authorizationUrl','ageEligibility']);
  for(const [k,v] of Object.entries(value)){if(!allowed.has(k))throw new ConsumerError('AUTHORITY_UNAVAILABLE');if(v&&typeof v==='object')safe(v);}
  return Object.freeze(value);
}
export function createBrowserClient({baseUrl,clientId,fetchImpl=fetch}){
  const u=new URL(baseUrl);if(u.protocol!=='https:'||u.origin!==baseUrl||!/^[a-z0-9-]+$/.test(clientId))throw new ConsumerError('INVALID_REQUEST');
  async function request(operation,body){
    try{
      const headers={};if(body){const c=await fetchImpl(`${baseUrl}/v1/${clientId}/csrf`,{credentials:'include',redirect:'error'});if(!c.ok)throw new ConsumerError('AUTHORITY_UNAVAILABLE');const token=await c.json();headers['content-type']='application/json';headers['x-sercle-csrf']=token.csrf;}
      const r=await fetchImpl(`${baseUrl}/v1/${clientId}/${operation}`,{method:body?'POST':'GET',credentials:'include',redirect:'error',headers,...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();
      if(operation==='session' && data.state==='AUTHORITY_UNAVAILABLE')return safe(data); if(!r.ok)throw new ConsumerError(safeErrorCodes.has(data.error)?data.error:'AUTHORITY_UNAVAILABLE');return safe(data);
    }catch(e){if(e instanceof ConsumerError)throw e;throw new ConsumerError('AUTHORITY_UNAVAILABLE');}
  }
  return Object.freeze({beginSignIn:()=>request('begin',{intent:'signin'}),beginCreateAccount:()=>request('begin',{intent:'signup'}),beginStepUp:()=>request('begin',{intent:'signin',stepUp:'mfa'}),beginReactivation:()=>request('begin',{intent:'signin',reactivate:true}),...Object.fromEntries(Object.entries(operations).map(([name,path])=>[name,(...args)=>request(path,name==='createProfile'?{profile:args[0]}:name==='updateProfile'?{profile:args[0],revision:args[1]}:name==='declareAge'?{birthYear:args[0]?.birthYear,birthMonth:args[0]?.birthMonth}:['signOut','requestDeactivation','requestDeletion','signOutEverywhere'].includes(name)?{}:undefined)])),
    // 1.4.0: the personal-data export is a document, not a session view: checked by its format id, returned as parsed JSON (browser only).
    exportData:async()=>{try{const r=await fetchImpl(`${baseUrl}/v1/${clientId}/export`,{method:'GET',credentials:'include',redirect:'error'});const d=await r.json();if(!r.ok)throw new ConsumerError(safeErrorCodes.has(d?.error)?d.error:'AUTHORITY_UNAVAILABLE');if(d?.format!=='sercle.account.export.v1')throw new ConsumerError('AUTHORITY_UNAVAILABLE');return d;}catch(e){if(e instanceof ConsumerError)throw e;throw new ConsumerError('AUTHORITY_UNAVAILABLE');}}});
}
// Native bridge contract: authentication presentation, verifiers, handoff and credential stay native.
// No generic HTTP/Keychain/readCredential bridge operation is exposed to product JavaScript.
export function createNativeClient(bridge){
  const names=['beginSignIn','beginCreateAccount','beginReactivation',...Object.keys(operations)];   // 1.5.0: beginReactivation (adapter runs it)
  return Object.freeze(Object.fromEntries(names.map(name=>[name,async(...args)=>{try{const value=safe(await bridge.invoke(name,args));if('authorizationUrl' in value)throw new ConsumerError('AUTHORITY_UNAVAILABLE');return value;}catch(e){throw new ConsumerError(safeErrorCodes.has(e?.code)?e.code:'AUTHORITY_UNAVAILABLE');}}])));
}
