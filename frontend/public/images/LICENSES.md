# Image licences

## art/ (made for this kit, CC0)
`retina-art-square-1600.jpg`, `mesh-dark-2400x1350.jpg`, `pattern-vessel-lines.svg`.
Procedurally drawn illustrations (not real patient photos). Free for any use, no credit needed.

## fundus/round/ and pipeline/ (derived, public domain)
Made by `scripts/generate-assets.py` from the NEI photos below and the mock heatmaps in `public/mocks/`:
circle-cropped retinas (`npdr`, `uncertain`, `clean`, `normal-hd`), matching heatmap overlays (`*-heatmap.webp`)
and Ben Graham preprocessed images (`pipeline/ben-graham-*.webp`). They inherit the public-domain status of the sources;
credit "National Eye Institute, National Institutes of Health" where practical.

## fundus-samples/ (downloaded from Wikimedia Commons)

| File | Shows | Source page | Licence / credit |
|---|---|---|---|
| `fundus-retinopathy-eda03.jpg` | Non-proliferative DR (haemorrhages, exudates) | https://commons.wikimedia.org/wiki/File:Fundus_retinopathy_EDA03.JPG | National Eye Institute (NIH) image; US-government work, public domain. Credit: "National Eye Institute, National Institutes of Health". |
| `fundus-proliferative-retinopathy-eda01.jpg` | Proliferative DR | https://commons.wikimedia.org/wiki/File:Fundus_Proliferative_retinopathy_EDA01.JPG | National Eye Institute (NIH), public domain. |
| `fundus-photograph-normal-retina-eda06.jpg` | Normal retina | https://commons.wikimedia.org/wiki/File:Fundus_photograph-normal_retina_EDA06.JPG | National Eye Institute (NIH), public domain. |
| `fundus-photograph-of-normal-left-eye.jpg` | Normal left eye, high resolution (1411²) | https://commons.wikimedia.org/wiki/File:Fundus_photograph_of_normal_left_eye.jpg | Uploaded by Mikael Häggström; released to the public domain / CC0 as far as I know. |

**Please confirm each licence on its source page before publishing.** The licence API was rate-limited from the cloud sandbox after these four downloads, so the table is from the file titles and known source collections, not from a fresh metadata read.

## Not downloaded yet (run the script)

[`fetch_commons_images.py`](fetch_commons_images.py) downloads the rest on your laptop (`python3 fetch_commons_images.py`), checks each licence automatically (keeps only public domain, CC0, CC BY, CC BY-SA) and writes `commons-licenses.json` with author and source for every file.

Fundus samples: `Fundus - diabetic retinopathy.png`, `Fundus photo showing scatter laser surgery for diabetic retinopathy EDA09.JPG`, `…focal laser surgery… EDA10.JPG`, `A sample retinal image with cotton wool spots and hemorrhages.png`, `Fundus photograph of normal right eye.jpg`, `Fundus photo Retina OD.jpg`, `Fundus photograph Retina OS.jpg`, `Fundus of eye normal.jpg`, `Fundus photograph of a healthy right eye (OD) from a myopic female Asian patient. Age 22.png`, `Right eye fundus photograph.jpg`, `Retinal vessel tortuosity.jpg`.

Backgrounds / scene photos: `Color retinography.jpg`, `Laser Doppler holography of retinal and choroidal blood flow.jpg`, `Retinal Image.png`, `Fundus photograph and its corresponding … OCT scan.jpg`, `2010-12-07-funduskamera-by-RalfR-02.jpg` (fundus camera), `Retinal camera.jpg`, `Fundus examination.jpg`, `ODocs visoScope.jpg` (smartphone fundus device).

## Other free sources for photos (check each image's licence)
- **Wellcome Collection** (many CC BY): https://wellcomecollection.org/images, search "retina", "eye".
- **NIH NEI media library** (public domain): https://www.nei.nih.gov/ (Image and Video Library).
- **CDC Public Health Image Library** (mostly public domain), e.g. DR fundus images: https://wwwn.cdc.gov/phil/Details.aspx?pid=20468
- **Unsplash / Pexels** (free licence, not CC; no attribution required): search "eye exam", "ophthalmologist", "diabetes glucose". Good for landing-page people shots.
- **IDRiD** (CC BY 4.0) for real lesion-rich fundus images with masks; see `../06-datasets/`.
