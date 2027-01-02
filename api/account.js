const {get,put,list,BlobPreconditionFailedError}=require("@vercel/blob");
const {identify}=require("../lib/identity.cjs");
const {account,check}=require("../lib/player.cjs");
const store={
  async members(){
    const users=[];
    let cursor;
    do {
      const page=await list({prefix:"members/",cursor,limit:500});
      for(let i=0;i<page.blobs.length;i+=12){
        const rows=await Promise.all(page.blobs.slice(i,i+12).map(b=>this.read(b.pathname)));
        for(const r of rows)if(r)users.push(r.data);
      }
      cursor=page.cursor;
    }while(cursor);
    return users;
  },
  async read(path) {
    // A compressed GET returns a weak ETag (W/...), which Blob rejects for ifMatch.
    // Read the original bytes so each write still checks the exact version we read.
    const item=await get(path,{access:"private",useCache:false,headers:{"Accept-Encoding":"identity"}});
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
    const identity=await identify(header);
    const reply=await account(store,body,identity,ip);
    res.end(JSON.stringify(reply));
  } catch(error) {
    if(!error.publicStatus)console.error("account storage",error.name,error.code);
    res.statusCode=error.publicStatus||503;
    res.end(JSON.stringify({error:error.publicStatus?error.message:"Dịch vụ tài khoản tạm gián đoạn. Hãy thử lại."}));
  }
};
