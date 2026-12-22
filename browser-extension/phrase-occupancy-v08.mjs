// Preserve longest-first reservation semantics with bounded character occupancy.
export function reservePhraseRanges(reserved,length){
 const occupied=reserved.length?new Uint8Array(length):null,full=[];
 for(const p of reserved){
  if(occupied.subarray(p.at,p.end).includes(1))continue;
  occupied.fill(1,p.at,p.end);full.push(p);
 }
 return {full,occupied};
}
