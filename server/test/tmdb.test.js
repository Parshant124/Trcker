import test from 'node:test';
import assert from 'node:assert/strict';
import {createTmdb} from '../src/services/tmdb.js';
const fixture={id:1,title:'Example',genre_ids:[28],vote_count:0};
const fetcher=async (url,opts)=>{assert.equal(opts.headers.Authorization,'Bearer test');return {ok:true,json:async()=>url.pathname.includes('/genre/')?{genres:[{id:28,name:'Action'}]}:{results:url.pathname.includes('/multi')?[{...fixture,media_type:'movie'},{id:2,media_type:'person'}]:Array(12).fill(fixture),page:1,total_pages:700,total_results:1000}};};
test('trending limits and normalizes results',async()=>{const result=await createTmdb({token:'test',fetcher}).trending('movie');assert.equal(result.length,10);assert.equal(result[0].rating,null);assert.deepEqual(result[0].genres,['Action']);});
test('search excludes people and caps pagination',async()=>{const result=await createTmdb({token:'test',fetcher}).search('example','all',1);assert.equal(result.items.length,1);assert.equal(result.totalPages,500);});
test('missing credentials are explicit',async()=>{await assert.rejects(createTmdb().trending('movie'),{status:503});});
test('upstream rate limit handled',async()=>{await assert.rejects(createTmdb({token:'test',fetcher:async()=>({ok:false,status:429})}).trending('movie'),{status:503});});
