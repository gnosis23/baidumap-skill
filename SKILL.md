---
name: baidu-map-cli
description: Baidu Map API CLI tool for geocoding, place search, directions, weather, and more. Use when needing to work with Baidu Map services including converting addresses to coordinates, searching for places, getting directions, checking weather, IP geolocation, road traffic, and POI extraction from text.
---

# Baidu Map CLI

A command-line interface for Baidu Map APIs with zero external dependencies.

## Prerequisites

- Node.js (built-in `https` and `url` modules only)
- `BAIDU_MAP_API_KEY` environment variable set

## Available Commands

### Geocoding

```bash
BAIDU_MAP_API_KEY=your_key node scripts/cli.js geocode "北京市海淀区上地十街10号"
```

### Reverse Geocoding

```bash
BAIDU_MAP_API_KEY=your_key node scripts/cli.js reverse-geocode 39.915 116.404
```

### Place Search

```bash
# Search by region
BAIDU_MAP_API_KEY=your_key node scripts/cli.js search "银行" --region "北京"

# Search by bounds
BAIDU_MAP_API_KEY=your_key node scripts/cli.js search "餐厅" --bounds "39.915,116.404;39.920,116.414"

# Search by location
BAIDU_MAP_API_KEY=your_key node scripts/cli.js search "酒店" --location "39.915,116.404"
```

### Place Details

```bash
BAIDU_MAP_API_KEY=your_key node scripts/cli.js place-details <uid> --scope 2
```

### Distance Matrix

```bash
BAIDU_MAP_API_KEY=your_key node scripts/cli.js distance "39.915,116.404" "39.920,116.410" --to "39.930,116.420" "39.940,116.430" --mode driving
```

Modes: `driving` (default), `walking`, `riding`, `motorcycle`

### Directions

```bash
BAIDU_MAP_API_KEY=your_key node scripts/cli.js directions "39.915,116.404" "39.930,116.420" --mode transit
```

Modes: `driving` (default), `walking`, `riding`, `transit`

### Weather

```bash
# By district ID
BAIDU_MAP_API_KEY=your_key node scripts/cli.js weather --districtId 110105

# By location
BAIDU_MAP_API_KEY=your_key node scripts/cli.js weather --location "116.404,39.915"
```

### IP Location

```bash
BAIDU_MAP_API_KEY=your_key node scripts/cli.js ip-location "202.108.22.220"
```

### Road Traffic

```bash
# By road name and city
BAIDU_MAP_API_KEY=your_key node scripts/cli.js road-traffic --road "北三环" --city "北京"

# By bounds
BAIDU_MAP_API_KEY=your_key node scripts/cli.js road-traffic --bounds "39.912,116.464;39.918,116.475"

# By polygon
BAIDU_MAP_API_KEY=your_key node scripts/cli.js road-traffic --vertexes "39.910,116.472;39.918,116.475;39.916,116.459;39.912,116.464"

# By circle
BAIDU_MAP_API_KEY=your_key node scripts/cli.js road-traffic --center "39.915,116.404" --radius 1000
```

### POI Extraction

Extract POI information from text content:

```bash
BAIDU_MAP_API_KEY=your_key node scripts/cli.js poi-extract "我想去北京西站，顺便在附近的西贝莜面村吃饭"
```

## Response Format

All commands output JSON to stdout. Check the exit code for success (0) or failure (non-zero).

## Error Handling

- Missing API key: Exit code 1 with error message to stderr
- API errors: Error details in stderr, exit code 1
- Invalid arguments: Usage hint in stderr, exit code 1
