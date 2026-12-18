import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../companion/extract.js';
import { normalizeRecommendations, allowedAffiliateUrl, recommendationToProduct } from '../src/companion.js';
const { productIdentity, metrics, affiliateUrl, imageUrl } = globalThis.ThalesExtract;
const now = new Date().toISOString();
const example = { key:'shopee-123-456', name:'Gelas stainless', price:25900, fee:8.5, rating:4.8, sold:1200, capturedAt:now, image:'https://down-id.img.susercontent.com/file/a', productUrl:'https://evil.example', affiliateUrl:'https://s.shopee.co.id/abc' };
test('canonical product URL removes trackers and rejects unrelated domains',()=>{
  assert.deepEqual(productIdentity('https://shopee.co.id/Gelas-i.123.456?x=private'),{key:'shopee-123-456',productUrl:'https://shopee.co.id/product/123/456'});
  assert.equal(productIdentity('https://shopee.co.id.evil.example/product/123/456'),null);
  assert.equal(productIdentity('https://shopee.co.id:8443/product/123/456'),null);
  assert.equal(productIdentity('https://affiliate.shopee.co.id/product/123/456').key,'shopee-123-456');
});
test('only explicitly labeled data is parsed, absent values are not invented',()=>{
  assert.deepEqual(metrics('Gelas Rp25.900 Komisi 8,5% Rating 4,8 1,2rb terjual'),{price:25900,fee:8.5,rating:4.8,sold:1200});
  assert.deepEqual(metrics('Diskon 77% Rp9.000'),{price:9000,fee:null,rating:null,sold:null});
  assert.equal(metrics('Rp20.000 1.2k sold').sold,1200);
  assert.equal(metrics('Rp20.000 1.200 terjual').sold,1200);
  assert.equal(metrics('Rp20.000 rating 5,5 komisi 101%').rating,null);
});
test('recommendation bridge bounds, sanitizes and deduplicates products',()=>{
  const items=normalizeRecommendations([example,{...example,price:30000},{...example,key:'invalid'},{...example,key:'shopee-1-2',price:-1,image:'javascript:alert(1)',affiliateUrl:'https://evil.example'}]);
  assert.equal(items.length,2);assert.equal(items[0].price,30000);assert.equal(items[0].productUrl,'https://shopee.co.id/product/123/456');
  assert.equal(items[1].price,null);assert.equal(items[1].image,'');assert.equal(items[1].affiliateUrl,'');
});
test('review rejects ordinary product links, missing commission, invalid prices and unsafe URLs',()=>{
  const p=normalizeRecommendations([example])[0];const v={name:p.name,price:p.price,fee:p.fee,url:p.affiliateUrl};
  assert.equal(recommendationToProduct(p,{...v,url:p.productUrl}),null);
  assert.equal(recommendationToProduct(p,{...v,fee:''}),null);
  assert.equal(recommendationToProduct(p,{...v,price:0}),null);
  assert.equal(recommendationToProduct(p,v).sourceKey,p.key);
  assert.equal(affiliateUrl('https://s.shopee.co.id/abc'),allowedAffiliateUrl('https://s.shopee.co.id/abc'));
  assert.equal(allowedAffiliateUrl('https://x@y.shopee.co.id/abc'),'');
  assert.equal(imageUrl('https://susercontent.com.evil.example/file/a'),'');
});
