// Same Firebase project, no reads or writes to Job Fighters' game profiles.
const {getApps,initializeApp}=require("firebase-admin/app");
const {getAuth}=require("firebase-admin/auth");
const {check}=require("./player.cjs");
const projectId="balowellbeing";
async function identify(header){
  check(typeof header==="string" && /^Bearer [\w.-]{40,8192}$/.test(header),"Hãy đăng nhập lại.",401);
  const app=getApps()[0]||initializeApp({projectId});
  let token;
  try {token=await getAuth(app).verifyIdToken(header.slice(7))}
  catch(e){
    check(!["app/network-error","auth/internal-error"].includes(e.code),"Chưa kết nối được Firebase.",503);
    check(false,"Phiên hết hạn. Hãy đăng nhập lại.",401);
  }
  const email=token.email||"";
  return {uid:token.uid,name:String(token.name||"Người chơi").slice(0,40),email,
    admin:token.admin===true&&token.email_verified===true&&email.toLowerCase()==="vunampsy@gmail.com"};
}
module.exports={identify};
