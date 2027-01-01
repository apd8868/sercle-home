# P4.1 Wind display fidelity (EARTH-PRO-001 phase 4, 2027-01-01 ~09:20 PT)
Audit of particles, arrows and barbs against "speed, direction, density and strength must carry clear scientific
meaning; never change the physical quantity for visuals". Data path unchanged (GFS u/v, sampling, readout).
Found correct, kept:
- Barbs (Research mode): m/s -> knots rounded to 5 kt; pennant 50, full 10, half 5, calm circle; only the symbol is
  rounded, never the sampled wind. Direction from the projected local east/north tangent (follows perspective).
- Particle advection: dLon scaled by 1/cos(lat); one uniform time compression per view, so local speed ratios are
  preserved; trail length = fixed time window, so length is proportional to speed; colour = speed bands per level.
Fixed (display only):
1. Particle seeding was uniform in latitude/longitude, i.e. denser per km² towards the poles (70–80°N had 3.87× the
   seeds per area of 0–10°N), so density carried a false signal. Now uniform in sin(lat): ratio 1.004.
2. Learn-mode arrow length was min(19, 7+0.5·speed) at every level: all winds above 24 m/s looked the same (most
   jet-stream winds). Now 7 + 12·min(1, speed/top), top = the level's highest colour band (30 m/s at 10 m, 75 m/s
   aloft): strictly increasing with speed up to where the colour scale also tops out.
- w.json 5/5 (numerical seeding check, WMO barb decomposition, arrow monotonicity, layer default, 0 page errors);
  headless simulation.
