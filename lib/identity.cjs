const {createHash}=require("node:crypto");
const {check}=require("./player.cjs");
const endpoint="https://asia-southeast1-balowellbeing.cloudfunctions.net/accountApi";
const verified=new Map();
async function call(header,action,data={},request=fetch) {
  const response=await request(endpoint,{method:"POST",redirect:"error",headers:{
    Authorization:header,"Content-Type":"application/json"
  },body:JSON.stringify({action,data}),signal:AbortSignal.timeout(9000)});
  check(response.status!==401,"Phiên Job Fighters đã hết. Hãy đăng nhập lại.",401);
  check(response.status!==403,"Không có quyền truy cập.",403);
  check(response.status!==404,"Không tìm thấy tài khoản Job Fighters.",404);
  check(response.status!==429,"Quá nhiều yêu cầu. Hãy thử lại sau một phút.",429);
  check(response.ok,"Chưa tải được hồ sơ Job Fighters. Hãy thử lại sau.",503);
  return (await response.json()).data;
}
// The old service verifies Firebase ID tokens and returns the caller's custom claim
// as admin. Never infer that claim from a profile field, email or client request.
async function identify(header,init,request=fetch,fresh=false) {
  check(typeof header==="string" && /^Bearer [\w.-]{40,8192}$/.test(header),"Hãy đăng nhập bằng tài khoản Job Fighters Classic.",401);
  const key=createHash("sha256").update(header).digest("hex");
  const cached=verified.get(key);
  if(!fresh && cached?.until>Date.now())return cached.user;
  if(init)await call(header,"accountInit",{},request);
  const data=await call(header,"accountRefresh",{},request);
  check(typeof data?.uid==="string" && data.uid && data.profile,"Hồ sơ chưa được xác nhận.",503);
  const user={uid:data.uid,name:String(data.profile.displayName||"Người chơi").slice(0,40),admin:data.admin===true};
  if(verified.size>=512)verified.delete(verified.keys().next().value);
  verified.set(key,{user,until:Date.now()+30000});
  return user;
}
// These are the only directory operations used by Tahano. No JFC wallet writes.
function directory(header,request=fetch) {
  const brief=u=>({uid:u.uid,name:u.displayName||"Người chơi",email:u.email||""});
  return {
    async list(query,cursor) {
      const data=query?await call(header,"adminSearch",{query,limit:25},request):
        await call(header,"adminListUsers",{cursor,limit:25},request);
      return {users:data.users.map(brief),total:data.totalAccounts,next:data.nextCursor};
    },
    async find(uid) {
      const data=await call(header,"accountRefresh",{targetUid:uid},request);
      check(data.uid===uid && data.profile,"Không tìm thấy tài khoản.",404);
      return brief({...data.profile,uid});
    }
  };
}
module.exports={identify,directory};
