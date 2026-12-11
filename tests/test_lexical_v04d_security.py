import http.client,importlib.util,json,pathlib,sys,threading,unittest
scripts=pathlib.Path(__file__).resolve().parents[1]/"scripts";sys.path.insert(0,str(scripts))
spec=importlib.util.spec_from_file_location("bridge",scripts/"lexical-v04d-local-bridge.py")
b=importlib.util.module_from_spec(spec);spec.loader.exec_module(b)
class SecurityTest(unittest.TestCase):
 def test_schema_and_consent(self):
  self.assertEqual(b.validate_request({"term":"bank","locale":"en"}),("bank","en"))
  for bad in [[],{"term":"bank","locale":"xx"},{"term":"bank","locale":"en","document":"private"},{"term":"bank","locale":"en","semanticContext":"private"},{"term":"bank","locale":"en","semantic":True},{"term":"bank","locale":"en","expand":"true"},{"term":"\ud800","locale":"en"}]:
   with self.subTest(bad=bad),self.assertRaises(ValueError):b.validate_request(bad)
  self.assertEqual(b.validate_request({"term":"bank","locale":"en","semantic":True,"semanticContext":"river"}),("bank","en"))
 def test_http_boundaries(self):
  server=b.BoundedServer(("127.0.0.1",0),b.Handler);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
  port=server.server_port;origin=f"http://127.0.0.1:{port}"
  def request(method,path,body=None,headers=None):
   conn=http.client.HTTPConnection("127.0.0.1",port,timeout=5)
   try:
    conn.request(method,path,body,headers or {});r=conn.getresponse();return r.status,dict(r.getheaders()),r.read()
   finally:conn.close()
  try:
   self.assertEqual(request("POST","/api/lexical","{}",{"Content-Type":"application/json","Origin":"https://example.invalid"})[0],403)
   self.assertEqual(request("GET","/api/lexical")[0],405)
   self.assertEqual(request("GET","/",headers={"Host":"example.invalid"})[0],403)
   status,headers,_=request("POST","/api/lexical",json.dumps({"term":"bank","locale":"en","semanticContext":"private"}),{"Content-Type":"application/json","Origin":origin})
   self.assertEqual(status,422);self.assertEqual(headers["Cache-Control"],"no-store");self.assertEqual(headers["X-Frame-Options"],"DENY")
   self.assertEqual(request("POST","/api/lexical","x"*12001,{"Content-Type":"application/json","Origin":origin})[0],422)
  finally:server.shutdown();server.server_close();thread.join()
if __name__=="__main__":unittest.main()
