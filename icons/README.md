# Icon Generation Instructions

## Method 1: Using the HTML Generator (Recommended)

1. Open `generate-icons.html` in a web browser
2. Click the "Download All Icons" button
3. Save each icon with its correct filename:
   - icon16.png
   - icon32.png
   - icon48.png
   - icon128.png
4. Place all PNG files in this directory

## Method 2: Using Online Tools

1. Use the `icon.svg` file
2. Go to an online SVG to PNG converter (e.g., https://cloudconvert.com/svg-to-png)
3. Convert the SVG to PNG at these sizes:
   - 16x16 pixels → save as icon16.png
   - 32x32 pixels → save as icon32.png
   - 48x48 pixels → save as icon48.png
   - 128x128 pixels → save as icon128.png

## Method 3: Using ImageMagick (Command Line)

```bash
convert icon.svg -resize 16x16 icon16.png
convert icon.svg -resize 32x32 icon32.png
convert icon.svg -resize 48x48 icon48.png
convert icon.svg -resize 128x128 icon128.png
```

## Method 4: Using Node.js

```bash
npm install sharp
node generate-icons.js
```

The extension will not load properly without these icon files!
