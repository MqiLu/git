async function ensureFile({read,create,expected,retries=2}){
  for(let i=0;i<=retries;i++){
    const before=await read();
    if(before.kind==="found"){
      if(before.content!==expected)throw Error("CONFLICT: refusing to overwrite an existing file");
      return {state:"verified",created:false,attempt:i+1};
    }
    if(before.kind!=="missing"){
      if(before.kind==="temporary"&&i<retries)continue;
      throw Error("READ_BLOCKED: "+before.kind);
    }
    const result=await create(expected);
    if(result.kind==="denied")throw Error("WRITE_DENIED");
    // A write may have succeeded even if its response was lost.
    const after=await read();
    if(after.kind==="found"){
      if(after.content!==expected)throw Error("CONFLICT: readback differs");
      return {state:"verified",created:true,attempt:i+1};
    }
    if(after.kind!=="missing"&&after.kind!=="temporary")throw Error("VERIFY_BLOCKED: "+after.kind);
    if(i===retries)throw Error("VERIFY_INCOMPLETE");
  }
  throw Error("VERIFY_INCOMPLETE");
}

async function runStages(stages){
  const history=[];
  for(const s of stages){
    try{
      if(await s.verify()){history.push({name:s.name,status:"already-verified"});continue;}
      await s.perform();
      if(!await s.verify())throw Error("readback failed");
      history.push({name:s.name,status:"verified"});
    }catch(e){history.push({name:s.name,status:"blocked",error:String(e.message||e)});return {complete:false,history};}
  }
  return {complete:true,history};
}

async function selfTest(){
 const results=[];const check=(ok,n)=>{if(!ok)throw Error(n);results.push(n)};
 let content=null,writes=0;
 const adapter={read:async()=>content===null?{kind:"missing"}:{kind:"found",content},create:async(v)=>{writes++;content=v;return {kind:"ok"}},expected:"sample"};
 check((await ensureFile(adapter)).created&&writes===1,"404 -> create -> read back");
 check(!(await ensureFile(adapter)).created&&writes===1,"rerun: no duplicate write");
 let conflict=false;try{await ensureFile({...adapter,expected:"different"})}catch(e){conflict=e.message.startsWith("CONFLICT")};check(conflict&&writes===1,"existing conflict: no overwrite");
 content=null;const ambiguous=await ensureFile({...adapter,create:async v=>{writes++;content=v;return {kind:"temporary"}}});check(ambiguous.created&&writes===2,"ambiguous write: read back before retry");
 let reads=0;check((await ensureFile({...adapter,read:async()=>++reads===1?{kind:"temporary"}:{kind:"found",content:"sample"}})).attempt===2,"transient read recovery");
 content=null;let denied=false;try{await ensureFile({...adapter,create:async()=>({kind:"denied"})})}catch(e){denied=e.message==="WRITE_DENIED"};check(denied&&writes===2,"permission denied stops safely");
 let a=false,b=false,attempt=0;const stages=[{name:"a",verify:async()=>a,perform:async()=>{a=true}},{name:"b",verify:async()=>b,perform:async()=>{if(++attempt===1)throw Error("temporary");b=true}}];
 check(!(await runStages(stages)).complete&&a&&!b,"first stage persists when later stage fails");
 const resume=await runStages(stages);check(resume.complete&&resume.history[0].status==="already-verified"&&attempt===2,"resume skips verified stage");
 return results;
}

module.exports={ensureFile,runStages,selfTest};
if(require.main===module)selfTest().then(x=>{for(const n of x)console.log('PASS '+n);}).catch(e=>{console.error(e);process.exitCode=1;});
