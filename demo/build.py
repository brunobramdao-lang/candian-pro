import json, pathlib, base64, re
R=pathlib.Path(__file__).resolve().parent.parent
html=(R/'public/index.html').read_text()
css=(R/'public/styles.css').read_text()
cat=json.dumps(json.loads((R/'data/catalogo.json').read_text()),ensure_ascii=False)
js=lambda p:(R/p).read_text().replace('</script','<\\/script')
head=html.split('<link rel="stylesheet" href="/styles.css">')[0]
head=re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>\n?','',head)
foto='data:image/jpeg;base64,'+base64.b64encode((R/'public/marca/rafael.jpg').read_bytes()).decode()
out=head+'<style>\n'+css+'\n</style>\n</head>\n<body>\n<div id="app"></div>\n<div id="print-area"></div>\n<div id="toast"></div>\n'
out+='<script>\n'+js('public/vendor/qrcode.js')+'\n</script>\n'
out+='<script>\n'+js('public/calc.js')+'\n</script>\n<script>\n'+js('public/pix.js')+'\n</script>\n<script>window.CATALOGO_DEMO='+cat.replace('</','<\\/')+';</script>\n'
b64=lambda f,t:'data:'+t+';base64,'+base64.b64encode((R/'demo'/'midia'/f).read_bytes()).decode()
midia={'logo':b64('logo-candian-demo.png','image/png'),'fotos':[b64('f1.jpg','image/jpeg'),b64('f2.jpg','image/jpeg'),b64('f3.jpg','image/jpeg')]}
out+='<script>window.DEMO_MIDIA='+json.dumps(midia)+';</script>\n'
out+='<script>\n'+js('demo/demo-api.js')+'\n</script>\n<script>\n'+js('public/app.js').replace('/marca/rafael.jpg',foto)+'\n</script>\n</body>\n</html>\n'
out=out.replace('<title>Candian Pro</title>','<title>Candian Pro · demonstração</title>')
(R/'demo/index.html').write_text(out)
print(len(out))
