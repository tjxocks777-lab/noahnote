// Only used by isolated CI config. Production main remains worker/index.js.
import worker,{AIQuotaLedger,StudyAlarm,TesterApply,NoahShelf,StudyRoom} from '../worker/index.js';
export {AIQuotaLedger,StudyAlarm,TesterApply,NoahShelf,StudyRoom};
export default {
 ...worker,
 async fetch(request,env,ctx){
   if(new URL(request.url).pathname==='/__test-reserve'){
     const stub=env.AI_LEDGER.get(env.AI_LEDGER.idFromName('noah-ai-credit-v1'));
     return stub.fetch('https://ledger.internal/reserve',{method:'POST',body:await request.text()});
   }
   return worker.fetch(request,env,ctx);
 }
};
