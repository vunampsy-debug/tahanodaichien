// Optional offline encoder. Rerun after sprite changes with Sharp available.
// Original lossless atlases remain the source for validation and editing.
const fs=require("node:fs"), path=require("node:path"),vm=require("node:vm");
const sharp=require("sharp");
const {createHash}=require("node:crypto");
process.chdir(path.resolve(__dirname,".."));
const data=vm.runInNewContext(fs.readFileSync("src/assets.js","utf8")+";ASSETS");
const hash=buf=>createHash("sha256").update(buf).digest("hex").slice(0,12);
async function pack() {
  const files={};
  for(const [id,{body}] of Object.entries(data.fighters)){
    for(const source of [body,body.hd].filter(Boolean)){
      const input=fs.readFileSync(path.join("public",source.uri));
      const result=await sharp(input).webp({quality:82,alphaQuality:100,smartSubsample:true,effort:4}).toBuffer();
      const name=id+(source===body?"":"-hd")+"-play."+hash(result)+".webp";
      fs.writeFileSync(path.join("public/media",name),result);
      files[source.uri]="./media/"+name;
      console.log(id,input.length,result.length);
    }
  }
  fs.writeFileSync("src/web-atlases.json",JSON.stringify(files,null,2)+"\n");
}
pack().catch(err=>{console.error(err);process.exitCode=1});
