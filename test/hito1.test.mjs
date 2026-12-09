import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectResponse,htmlText} from '../scripts/collect-hito1.mjs';
test('hito1 rechaza bloqueo HTTP 200 y cuerpo ajeno al documento',()=>{
 const d={format:'html',markers:['15633','25/9/2026']};
 assert.equal(inspectResponse(200,'text/html','<title>Just a moment</title>15633 25/9/2026',d).usable,false);
 assert.equal(inspectResponse(200,'text/html','Inicio portal',d).usable,false);
 assert.equal(inspectResponse(503,'text/html','15633 25/9/2026',d).usable,false);
 assert.equal(inspectResponse(200,'text/html','15633 fecha 25/9/2026',d).usable,true);
});
test('hito1 exige identidad oficial JSON',()=>{
 const d={format:'json',expectedId:29359};
 const body=id=>JSON.stringify({status:true,data:{weatherWarning:{id}}});
 assert.equal(inspectResponse(200,'application/json',body(29359),d).usable,true);
 assert.equal(inspectResponse(200,'application/json',body(123),d).usable,false);
 assert.equal(inspectResponse(200,'application/json','no json',d).usable,false);
});
test('texto elimina scripts y conserva contenido',()=>{
 assert.equal(htmlText('<script>falso</script><p>Hecho &amp; fuente</p>'),'Hecho & fuente');
});
