import test from 'node:test';
import assert from 'node:assert/strict';
import {dailySite,setDailySite} from '../browser-extension/daily-site.mjs';
const site=dailySite('https://x.com/a'),other=dailySite('https://other.example/a');
function fixture({enabled=false,granted=false,registered=false,fail='',deny=false}={}){
 let sites=[other.origin,...(enabled?[site.origin]:[])],permissions=new Set([other.pattern,...(granted?[site.pattern]:[])]),scripts=new Map([[other.id,{id:other.id}],...(registered?[[site.id,{id:site.id}]]:[])]),calls=[];
 const api={
  permissions:{contains:async({origins})=>{calls.push('contains');return origins.every(x=>permissions.has(x))},request:async({origins})=>{calls.push('request');if(deny)return false;origins.forEach(x=>permissions.add(x));return true},remove:async({origins})=>{calls.push('remove');if(fail==='remove')return false;origins.forEach(x=>permissions.delete(x));return true}},
  storage:{local:{get:async()=>({parenoDailySites:[...sites]}),set:async v=>{calls.push('storage');if(fail==='storage')throw Error('storage');sites=[...v.parenoDailySites]}}},
  scripting:{getRegisteredContentScripts:async({ids})=>ids.filter(x=>scripts.has(x)).map(x=>scripts.get(x)),registerContentScripts:async rows=>{calls.push('register');if(fail==='register')throw Error('register');for(const x of rows)scripts.set(x.id,x);if(fail==='partial-register')throw Error('partial-register')},unregisterContentScripts:async({ids})=>{calls.push('unregister');if(fail==='unregister')throw Error('unregister');ids.forEach(x=>scripts.delete(x))},executeScript:async()=>{calls.push('inject');if(fail==='inject')throw Error('inject');return []}}
 };
 return {api,calls,snapshot:()=>({enabled:sites.includes(site.origin),granted:permissions.has(site.pattern),registered:scripts.has(site.id),other:sites.includes(other.origin)&&permissions.has(other.pattern)&&scripts.has(other.id)})};
}
const off={enabled:false,granted:false,registered:false,other:true};
test('P02 permission request starts before first asynchronous continuation',async()=>{
 const f=fixture();const pending=setDailySite(f.api,site,1,true);assert.deepEqual(f.calls,['contains','request']);await pending;assert.deepEqual(f.snapshot(),{enabled:true,granted:true,registered:true,other:true});
});
for(const fail of ['register','partial-register','inject','storage']){
 test('P02 rolls back newly granted access after '+fail,async()=>{
  const f=fixture({fail});await assert.rejects(setDailySite(f.api,site,1,true),/could not start/);assert.deepEqual(f.snapshot(),off);
 });
}
test('P02 denied request never changes site or registration',async()=>{const f=fixture({deny:true});await assert.rejects(setDailySite(f.api,site,1,true),/not granted/);assert.deepEqual(f.snapshot(),off);assert.deepEqual(f.calls,['contains','request'])});
test('P02 preserves previous grant and registration on reinjection failure',async()=>{const f=fixture({enabled:true,granted:true,registered:true,fail:'inject'});await assert.rejects(setDailySite(f.api,site,1,true),/could not start/);assert.deepEqual(f.snapshot(),{enabled:true,granted:true,registered:true,other:true})});
test('P02 preserves pre-existing permission but removes newly created script on failure',async()=>{const f=fixture({granted:true,fail:'inject'});await assert.rejects(setDailySite(f.api,site,1,true),/could not start/);assert.deepEqual(f.snapshot(),{...off,granted:true})});
test('P02 disable continues revocation after unregister failure and reports partial cleanup',async()=>{const f=fixture({enabled:true,granted:true,registered:true,fail:'unregister'});await assert.rejects(setDailySite(f.api,site,1,false),/cleanup is incomplete/);assert.deepEqual(f.snapshot(),{...off,registered:true});assert.ok(f.calls.includes('remove'))});
test('P02 disable detects permission surviving removal',async()=>{const f=fixture({enabled:true,granted:true,registered:true,fail:'remove'});await assert.rejects(setDailySite(f.api,site,1,false),/cleanup is incomplete/);assert.deepEqual(f.snapshot(),{...off,granted:true})});
test('P02 disable still attempts unregister and removal after storage failure',async()=>{const f=fixture({enabled:true,granted:true,registered:true,fail:'storage'});await assert.rejects(setDailySite(f.api,site,1,false),/cleanup is incomplete/);assert.deepEqual(f.snapshot(),{...off,enabled:true})});
test('P02 repeated disable is idempotent and does not touch other origins',async()=>{const f=fixture({enabled:true,granted:true,registered:true});await setDailySite(f.api,site,1,false);await setDailySite(f.api,site,1,false);assert.deepEqual(f.snapshot(),off)});
