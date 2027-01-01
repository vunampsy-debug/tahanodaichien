const {get,put,BlobPreconditionFailedError}=require("@vercel/blob");
const {identify,directory}=require("../lib/identity.cjs");
const {account,check}=require("../lib/player.cjs");
const store={
  async read(path) {
    const item=await get(path,{access:"private",useCache:false});
    if(!item)return null;
    return {data:await new Response(item.stream).json(),etag:item.blob.etag};
  },
  async write(path,p,etag) {
    try {
      await put(path,JSON.stringify(p),{access:"private",contentType:"application/json",addRandomSuffix:false,
        allowOverwrite:!!etag,ifMatch:etag});
    } catch(error) {
      if(error instanceof BlobPreconditionFailedError || /already exists/i.test(error.message))
        check(false,"Dữ liệu vừa thay đổi. Kiểm tra lại trước khi thử tiếp.",409);
      throw error;
    }
  }
};
module.exports=async function handler(req,res) {
  res.setHeader("Cache-Control","private, no-store");
  res.setHeader("Content-Type","application/json; charset=utf-8");
  try {
    check(req.method==="POST"&&req.headers.origin==="https://"+req.headers.host &&
      req.headers["content-type"]?.split(";")[0]==="application/json","Yêu cầu không hợp lệ.",403);
    const body=req.body;
    check(body && typeof body.op==="string" && JSON.stringify(body).length<850000,"Dữ liệu không hợp lệ.");
    const ip=req.headers["x-vercel-forwarded-for"]||req.headers["x-forwarded-for"]||req.socket.remoteAddress;
    const header=req.headers.authorization;
    const identity=body.op==="verify"?null:await identify(header,body.op==="me",fetch,body.op==="admin"||body.op==="pick");
    const reply=await account(store,body,identity,ip,directory(header));
    res.end(JSON.stringify(reply));
  } catch(error) {
    if(!error.publicStatus)console.error("account storage",error.name,error.code);
    res.statusCode=error.publicStatus||503;
    res.end(JSON.stringify({error:error.publicStatus?error.message:"Dịch vụ tài khoản tạm gián đoạn. Hãy thử lại."}));
  }
};
