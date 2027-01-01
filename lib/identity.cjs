const {createHash}=require("node:crypto");
const {check}=require("./player.cjs");
const endpoint="https://asia-southeast1-balowellbeing.cloudfunctions.net/accountApi";
const verified=new Map();
// Use only the authenticated user's UID and display name. All JFC wallet/inventory fields stay out of Tahano.
async function identify(header,init,request=fetch) {
  check(typeof header==="string" && /^Bearer [\w.-]{40,8192}$/.test(header),"Hãy đăng nhập bằng tài khoản Job Fighters Classic.",401);
  const key=createHash("sha256").update(header).digest("hex");
  const cached=verified.get(key);
  if(cached?.until>Date.now())return cached.user;
  async function call(action){
    const response=await request(endpoint,{method:"POST",redirect:"error",headers:{
      Authorization:header,"Content-Type":"application/json"
    },body:JSON.stringify({action,data:{}}),signal:AbortSignal.timeout(10000)});
    check(response.status!==401&&response.status!==403,"Phiên Job Fighters đã hết. Hãy đăng nhập lại.",401);
    check(response.ok,"Chưa tải được hồ sơ Job Fighters. Hãy thử lại sau.",503);
    return (await response.json()).data;
  }
  if(init)await call("accountInit");
  const data=await call("accountRefresh");
  check(typeof data?.uid==="string" && data.uid && data.profile,"Hồ sơ chưa được xác nhận.",503);
  const user={uid:data.uid,name:String(data.profile.displayName||"Người chơi").slice(0,40)};
  if(verified.size>=512)verified.delete(verified.keys().next().value);
  verified.set(key,{user,until:Date.now()+30000});
  return user;
}
module.exports={identify};
