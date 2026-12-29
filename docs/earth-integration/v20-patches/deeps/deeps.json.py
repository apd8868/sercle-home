# Builds assets/data/earth/deeps.json from Bongiovanni, Stewart & Jamieson (2022) Table 1 (read 2026-12-29 from the
# CC BY 4.0 open copy at nora.nerc.ac.uk/id/eprint/530930). EM 124 depth and its uncertainty; coordinates as printed.
import json,sys
A='Bongiovanni, Stewart & Jamieson 2022, Geoscience Data Journal 9:108-123, Table 1, doi 10.1002/gdj3.122 (CC BY 4.0)'
R=[('Molloy Hole (Arctic Ocean)',79.194,2.706,5551,14),('Brownson Deep, Puerto Rico Trench (Atlantic Ocean)',19.712,-67.311,8378,5),
 ('Meteor Deep, South Sandwich Trench',-55.230,-26.173,8265,13),('Unnamed deep, Java Trench (Indian Ocean)',-11.129,114.942,7187,13),
 ('Dordrecht Deep, Diamantina Fracture Zone',-33.631,101.356,7019,17),('Challenger Deep, Mariana Trench (Pacific Ocean)',11.369,142.587,10924,15),
 ('Horizon Deep, Tonga Trench',-23.270,-174.740,10816,16),('Unnamed deep, South Sandwich Trench (Southern Ocean)',-60.479,-25.542,7432,13)]
o={'source':'Measured deepest places of each ocean (Five Deeps Expedition 2018-2019): '+A+'. Depth = calibrated Kongsberg EM 124 multibeam depth with its stated uncertainty (m); coordinates as printed (0.001 deg). Shown within 1.5 km beside the grid depth, never instead of it.',
 'fields':['name','lat','lon','depthM','uncertaintyM','authority'],'deeps':[[n,la,lo,d,u,A] for n,la,lo,d,u in R]}
json.dump(o,open(sys.argv[1],'w',encoding='utf-8',newline='\n'),ensure_ascii=False,indent=0);print(len(R))
