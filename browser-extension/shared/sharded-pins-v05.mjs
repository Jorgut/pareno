// Observed full-corpus Chromium research results. Not a distribution approval.
import {verifyManifest} from './sharded-research-index-v05.mjs';
const pins={
  "es": {
    "count": 878803,
    "shards": 176,
    "bytes": 234459481,
    "digest": "c39053a19b17562761e491bae2bc5573ae4016b68d3ba80263e989bb05166962",
    "exportRevision": 1
  },
  "fr": {
    "count": 460514,
    "shards": 93,
    "bytes": 116707486,
    "digest": "427a3dbace0cfcc56c963a6cd055909769270a337d92c26425ee5bfb3a7b8fbd",
    "exportRevision": 2
  },
  "de": {
    "count": 634004,
    "shards": 127,
    "bytes": 177436085,
    "digest": "c11f69e4fc747228dfebf32efb4fa32a0f86c1f6bb842284636bc7b87ef301c1",
    "exportRevision": 2
  },
  "ru": {
    "count": 492633,
    "shards": 99,
    "bytes": 155736313,
    "digest": "237de27d87bac59f5fb266f5602faef0b1c46cbd365cb81f10e5dbe4ae53c30f",
    "exportRevision": 2
  },
  "ko": {
    "count": 75424,
    "shards": 16,
    "bytes": 26164347,
    "digest": "2128106317ea5528c299791e5da5a104dd05ac634ae30cc5e03f065c2d24d351",
    "exportRevision": 2
  },
  "ar": {
    "count": 60090,
    "shards": 13,
    "bytes": 12709197,
    "digest": "f06cb8064f9147384efe89d1f3d2abbd8393b42f0bb77315522b2832af6fce9d",
    "exportRevision": 2
  },
  "he": {
    "count": 23918,
    "shards": 5,
    "bytes": 5160657,
    "digest": "67e9aef52bfebcd2782187a65ccca44db1d2c879a48a65c722e34a1f665c0069",
    "exportRevision": 2
  }
};
export function shardedCatalog(){return Object.entries(pins).map(([locale,p])=>({locale,...p,source:'english-wiktionary-kaikki',snapshot:'2026-10-01',definitionLocale:'en',distributionStatus:'research-only'}))}
export async function verifyPinnedManifest(locale,bytes){
 if(!Object.hasOwn(pins,locale))throw Error('Unapproved locale');
 const p=pins[locale],m=await verifyManifest(bytes,p.digest);
 if(m.locale!==locale||m.count!==p.count||m.shards.length!==p.shards||m.shards.reduce((n,s)=>n+s.bytes,0)!==p.bytes||(m.exportRevision??1)!==p.exportRevision)throw Error('Pinned manifest identity mismatch');
 return m;
}
