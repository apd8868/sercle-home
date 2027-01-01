Supplementary Material: Comparing 545 Million Years of Sea-Level Change: New Insights from the TopoChronia QGIS Plugin

====================
OVERVIEW
====================

This supplementary material includes palaeogeographic maps and sea-level information derived from the TopoChronia QGIS plugin. 
The data spans the Phanerozoic, with maps back until 545 million years (Ma) for v0 and 550 Ma for v1, providing insights into sea-level fluctuations and palaeogeographic reconstructions.



====================
CONTENTS
====================

1. Maps: Fully quantified palaeogeographic maps derived from PANALESIS v0 (000 - 545 Ma) and v1 (330 - 550 Ma). All maps are in ESRI:54034 World Equal Cylindrical Area (WCEA) projection, and in GeoTiFF format. This is done on purpose, to have a global projection with pixels of equal areas, and meters units so that area and volume calculations are straightforward. The pixels resolution is 10x10km (more or less corresponding to 0.1°x0.1° at the equator).
2. Sea-level summaries: Text files with insights derived metrics from the maps for each reconstruction.

====================
SOFTWARE REQUIREMENTS: 
====================

The TopoChronia plugin requires QGIS. It is available on GitHub at https://github.com/florianfranz/topo_chronia.
Information about requirements of QGIS and Python versions, as well as external dependencies, please refer to the TopoChronia docs at https://topo-chronia.readthedocs.io/en/latest/
Results were obtained using v1.0.0-beta, available at https://github.com/florianfranz/topo_chronia/releases/tag/v1.0.0-beta



====================
STRUCTURE
====================

/Maps: Contains the palaeogeographic maps for v0 and v1
/Sea-level_summaries: Contains the sea-level information for v0 and v1.
	Each summary file contains the following fields:
		age = reconstruction age in Ma
		initial_volume = calculated oceans volume (under z=0m) from the raw synthetic topography
		initial_area = calculated oceans area (under z=0m) from the raw synthetic topography
		z_full_volume = Full height of water to be added in order to reach reference oceanic volume from ETOPO. Corresponds to the h term in Equation 2, and the values in Figure 3 (uncorrected sea-level).
		area_full_volume = adjusted oceanic area corresponding to the contours at the z_full_volume elevation.
		dSL = Eustasy-adjusted sea-level height according to Airy's equations. Defined in Equation 1 and Figure 2. Values are plotted in Figures 4, 5 and 6.
		subsidence = subsidence value corresponding to the dSL value, according to Airy's equations. Defined in Equation 1 and Figure 2.



====================
CONTACT INFORMATION
====================

For any questions or support, please contact:

Florian Franziskakis (florian.franziskakis@unige.ch)



====================
License
====================

This work is licensed under a Creative Commons Attribution 4.0 International License. You should have received a copy of the license along with this work. If not, see https://creativecommons.org/licenses/by/4.0/