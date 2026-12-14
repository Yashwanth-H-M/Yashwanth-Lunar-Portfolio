"""Serve the verified public contribution calendar for Yashwanth H M."""
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from http.server import BaseHTTPRequestHandler
from datetime import date,timedelta
from http.client import HTTPException
import json,re

PUBLIC='https://github.com/users/Yashwanth-H-M/contributions'

class Calendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cell={}
        self.hints={}
        self.tip=None
        self.heading=False
        self.total=''
    def handle_starttag(self,name,attrs):
        a=dict(attrs)
        if name=='td' and 'data-date' in a:
            self.cell[a['id']]=(date.fromisoformat(a['data-date']),int(a['data-level']))
        if name=='tool-tip':
            self.tip=a.get('for')
        if name=='h2':self.heading=True
    def handle_data(self,data):
        if self.heading:self.total+=' '+data
        if self.tip:
            match=re.match(r'(No|[0-9,]+) contributions? on ',data.strip())
            if match:
                self.hints[self.tip]=int(match[1].replace(',','')) if match[1]!='No' else 0
    def handle_endtag(self,name):
        if name=='tool-tip':self.tip=None
        if name=='h2':self.heading=False
    def validated(self):
        if not 364<=len(self.cell)<=372:raise ValueError('Incomplete calendar')
        data=sorted((day,self.hints[key],level) for key,(day,level) in self.cell.items())
        start=data[0][0]
        for i,(d,n,level) in enumerate(data):
            if d!=start+timedelta(days=i) or level not in range(5) or bool(n)!=bool(level):
                raise ValueError('Inconsistent day or intensity')
        expected=re.search(r'([0-9,]+) contributions? in the last year', ' '.join(self.total.split()))
        if not expected or int(expected[1].replace(',',''))!=sum(n for d,n,l in data):
            raise ValueError('Calendar disagrees with the profile total')
        return data

def refresh():
    req=Request(PUBLIC,headers={'Accept':'text/html','Accept-Language':'en-US','User-Agent':'Yashwanth-Portfolio-Calendar/1.0'})
    with urlopen(req,timeout=8) as response:
        if response.url!=PUBLIC:raise ValueError('Unexpected source')
        html=response.read(1_000_000).decode('utf-8')
    calendar=Calendar()
    calendar.feed(html)
    data=calendar.validated()
    values={'first':data[0][0].isoformat(),'counts':[n for d,n,l in data],
            'levels':''.join(str(l) for d,n,l in data)}
    return values

class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            data=refresh()
        except (OSError,ValueError,KeyError,TypeError,HTTPException):
            data={'unavailable':True}
        body=json.dumps(data,separators=(',',':')).encode('ascii')
        self.send_response(200)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','public, max-age=0, must-revalidate')
        if 'counts' in data:
            self.send_header('Vercel-CDN-Cache-Control','public, s-maxage=45, stale-while-revalidate=60')
        else:
            self.send_header('Vercel-CDN-Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
