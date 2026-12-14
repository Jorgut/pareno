// Bounded local review session. No passive tracking or persisted session history.
export const SESSION_LIMIT=10;
export function startSession(queue,limit=SESSION_LIMIT){
 if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid session size');
 const keys=[...new Set(queue.map(r=>r.key))].slice(0,limit);
 return {keys,index:0,answered:0,skipped:0,changed:0};
}
export function advanceSession(s,key,outcome){
 if(!s||s.keys[s.index]!==key||!['answered','skipped','changed'].includes(outcome))throw Error('Review session changed');
 return {...s,index:s.index+1,[outcome]:s[outcome]+1};
}
export function reconcileSession(s,queue){
 const current=new Map(queue.map(r=>[r.key,r]));
 let next=s;
 while(next&&next.index<next.keys.length&&!current.has(next.keys[next.index]))next=advanceSession(next,next.keys[next.index],'changed');
 return {session:next,row:next?current.get(next.keys[next.index])??null:null};
}
export function sessionProgress(s){return s?{total:s.keys.length,completed:s.index,answered:s.answered,skipped:s.skipped,changed:s.changed,finished:s.index===s.keys.length}:null}
