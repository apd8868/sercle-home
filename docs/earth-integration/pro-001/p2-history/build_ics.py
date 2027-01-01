# ICS international time scale snapshot from Macrostrat (timescale 11 "international intervals", CC BY 4.0; ages follow
# the ICS International Chronostratigraphic Chart). Adds the Hadean, whose base ICS leaves informal (~4567 Ma).
import json,sys,datetime
d=json.load(open('intervals.json',encoding='utf-8'))['success']['data']
out=[{'name':x['name'],'type':x['int_type'],'base':x['b_age'],'top':x['t_age'],'color':x['color']} for x in d]
out.append({'name':'Hadean','type':'eon','base':4567,'top':4031,'color':'#AE027E','informal_base':True})
json.dump({'source':'Macrostrat API v2, timescale_id 11 "international intervals" (CC BY 4.0), ages per the ICS International Chronostratigraphic Chart; Hadean added with informal base ~4567 Ma (age of the Solar System)','retrieved':datetime.date.today().isoformat(),'intervals':sorted(out,key=lambda x:(-x['base'],x['top']))},open(sys.argv[1]+'/ics.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(out))
