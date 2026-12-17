import assert from 'node:assert/strict';import{test}from'node:test';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import{prepareWholeThree}from'./cove-whole-three.mjs';import{decodePng,encodePng}from'./spelling-stickers.mjs';import{assertPngPixelContract}from'./png-pixel-contract.mjs';
const root='assets/source/cove/whole-three-v1/',hash=b=>createHash('sha256').update(b).digest('hex'),b=readFileSync('public/assets/cove/bay1-b-v1/platform.png'),p=readFileSync('public/assets/cove/remaining-two-v1/pool3.png');
test('whole three use exact full approved sources, correct identity profile, no masks/body crop or new repairs',()=>{const r=prepareWholeThree(b,p),source=decodePng(b),identity=decodePng(p);assert.equal(hash(r.pool2.image.data),hash(identity.data));assert.equal(hash(r.hollow.image.data),hash(source.data));const record=JSON.parse(readFileSync(root+'preparation.json'));for(const [name,size]of Object.entries({hollow:[140,30],pool1:[100,22],pool2:[90,18]})){const {image,png}=r[name];assert.deepEqual([image.width,image.height],size);for(let x=0;x<image.width;x++){assert.equal(image.data[x*4+3],255);let depth=0;for(let y=0;y<image.height;y++)if(image.data[(y*image.width+x)*4+3])depth=y+1;assert.equal(depth,record.roles[name].depthProfile[x]);for(let y=0;y<depth;y++)assert.equal(image.data[(y*image.width+x)*4+3],255);}const prepared=readFileSync(root+'prepared/'+name+'.png'),pub=readFileSync('public/assets/cove/whole-three-v1/'+name+'.png');assert.equal(hash(prepared),record.roles[name].pngSha256);assert.equal(prepared.equals(pub),true);assert.equal(png.equals(prepareWholeThree(b,p)[name].png),true);assertPngPixelContract(png,prepared,record.roles[name]);for(const at of [0,3,(image.width+1)*4+3,image.data.length-1]){const bad={...image,data:Uint8Array.from(image.data)};bad.data[at]^=1;assert.throws(()=>assertPngPixelContract(encodePng(bad),prepared,record.roles[name]));}const crc=Buffer.from(png);crc[29]^=1;assert.throws(()=>assertPngPixelContract(crc,prepared,record.roles[name]));assert.throws(()=>assertPngPixelContract(encodePng({...image,width:image.width-1}),prepared,record.roles[name]));}
for(let y=0;y<22;y++)for(let x=0;x<100;x++){const sx=Math.floor((x+.5)/(5/7)),sy=Math.floor((y+.5)/(5/7)),at=(y*100+x)*4;assert.equal(Buffer.from(r.pool1.image.data.slice(at,at+4)).equals(Buffer.from(sy<30?source.data.slice((sy*140+sx)*4,(sy*140+sx)*4+4):[0,0,0,0])),true);}
assert.equal(record.roles.pool2.depthProfile[1],4);assert.equal(record.roles.pool2.depthProfile[76],11);assert.throws(()=>prepareWholeThree(Buffer.concat([b,Buffer.from('x')]),p));assert.throws(()=>prepareWholeThree(b,Buffer.concat([p,Buffer.from('x')])));});

import{beforeWholeThree}from'./whole-three-preservation.mjs';
test('Cove rock projection rejects unrelated trail and terrain changes', () => {
  for (const path of ['src/world/sandy-cove.ts', 'src/world/cove-terrain.ts']) {
    const bytes = readFileSync(path);
    assert.equal(beforeWholeThree(path, bytes).equals(readFileSync(root + 'baseline/' + path.split('/').at(-1))), true);
    assert.throws(() => beforeWholeThree(path, Buffer.concat([bytes, Buffer.from('\n// unrelated')])));
  }
  const s = readFileSync('src/world/sandy-cove.ts', 'utf8');
  for (const bad of [
    s.replace('2420: 284', '2420: 283'),
    s.replace('[3240, 242]', '[3240, 241]'),
    s.replace("'cove-pool-stone-3', 2380, 284", "'cove-pool-stone-3', 2380, 283"),
  ]) assert.throws(() => beforeWholeThree('src/world/sandy-cove.ts', Buffer.from(bad)));
});

test('immutable current role/native records and direct source contracts remain factual',()=>{const bytes=readFileSync(root+'preparation.json');assert.equal(hash(bytes),'53808fc44e3c33159146b77b4b08efcac75d0fd7fa74b0fa43f52ee4bb03341e');const r=JSON.parse(bytes),c=JSON.parse(readFileSync(root+'contract.json'));for(const [name,id]of Object.entries({hollow:'cove-hollow-shelf',pool1:'cove-pool-stone-1',pool2:'cove-pool-stone-2'})){assert.equal(r.roles[name].id,id);const role=c.roles.find(p=>p.id===id);assert.deepEqual([r.roles[name].width,r.roles[name].height],role.source.nativeCanvas);assert.equal(r.roles[name].pixelSha256,role.source.rgbaSha256);assert.deepEqual(r.roles[name].depthProfile,role.source.depthProfile);assert.equal(r.roles[name].repairs,0);assert.equal(r.roles[name].bodyEndCrop,0);}});
