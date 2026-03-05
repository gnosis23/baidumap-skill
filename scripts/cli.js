#!/usr/bin/env node

/**
 * Baidu Map CLI Tool
 * Equivalent to index.ts but with zero dependencies (uses only Node.js built-in modules)
 * 
 * Usage: BAIDU_MAP_API_KEY=your_key node cli.js <command> [args...]
 * 
 * Commands:
 *   geocode <address>
 *   reverse-geocode <latitude> <longitude>
 *   search <query> [--region <region>] [--bounds <bounds>] [--location <location>]
 *   place-details <uid> [--scope <scope>]
 *   distance <origin1> <origin2> ... --to <dest1> <dest2> ... [--mode <driving|walking|riding|motorcycle>]
 *   directions <origin> <destination> [--mode <driving|walking|riding|transit>]
 *   weather [--districtId <id>] [--location <lat,lng>]
 *   ip-location <ip>
 *   road-traffic [--road <name> --city <city>] [--bounds <bounds>] [--vertexes <vertexes>] [--center <center> --radius <radius>]
 *   poi-extract <text>
 */

const https = require('https');
const url = require('url');

const BAIDU_MAP_API_KEY = process.env.BAIDU_MAP_API_KEY;
if (!BAIDU_MAP_API_KEY) {
  console.error("Error: BAIDU_MAP_API_KEY environment variable is not set");
  process.exit(1);
}

// Helper function to make HTTP GET request
function httpGet(apiUrl) {
  return new Promise((resolve, reject) => {
    const parsedUrl = url.parse(apiUrl);
    const options = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.path,
      method: 'GET',
      headers: {
        'User-Agent': 'BaiduMap-CLI/1.0'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('Failed to parse response: ' + data));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    req.end();
  });
}

// Helper function to make HTTP POST request
function httpPost(apiUrl, params) {
  return new Promise((resolve, reject) => {
    const parsedUrl = url.parse(apiUrl);
    const postData = new URLSearchParams(params).toString();
    const options = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'BaiduMap-CLI/1.0',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('Failed to parse response: ' + data));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    req.write(postData);
    req.end();
  });
}

// Build URL with common parameters
function buildUrl(baseUrl, params) {
  const u = new URL(baseUrl);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) {
      u.searchParams.append(k, String(v));
    }
  });
  u.searchParams.append('ak', BAIDU_MAP_API_KEY);
  u.searchParams.append('output', 'json');
  u.searchParams.append('from', 'node_mcp');
  return u.toString();
}

// API Handlers
async function handleGeocode(address) {
  const apiUrl = buildUrl('https://api.map.baidu.com/geocoding/v3/', { address });
  const data = await httpGet(apiUrl);
  
  if (data.status !== 0) {
    throw new Error(`Geocoding failed: ${data.message || data.status}`);
  }

  return {
    location: data.result.location,
    precise: data.result.precise,
    confidence: data.result.confidence,
    comprehension: data.result.comprehension,
    level: data.result.level
  };
}

async function handleReverseGeocode(latitude, longitude) {
  const apiUrl = buildUrl('https://api.map.baidu.com/reverse_geocoding/v3/', {
    location: `${latitude},${longitude}`,
    extensions_poi: '1'
  });
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`Reverse geocoding failed: ${data.message || data.status}`);
  }

  return {
    place_id: data.result.pois?.[0]?.uid || null,
    location: data.result.location,
    formatted_address: data.result.formatted_address,
    formatted_address_poi: data.result.formatted_address_poi,
    business: data.result.business,
    business_info: data.result.business_info,
    addressComponent: data.result.addressComponent,
    edz: data.result.edz,
    pois: data.result.pois,
    roads: data.result.roads,
    poiRegions: data.result.poiRegions,
    sematic_description: data.result.sematic_description,
    cityCode: data.result.cityCode
  };
}

async function handlePlaceSearch(query, region, bounds, location) {
  const params = { query };
  if (region) params.region = region;
  if (bounds) params.bounds = bounds;
  if (location) params.location = location;
  
  const apiUrl = buildUrl('https://api.map.baidu.com/place/v2/search', params);
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`Place search failed: ${data.message || data.status}`);
  }

  const places = data.results || data.result || [];
  return {
    result_type: data.result_type,
    query_type: data.query_type,
    results: places.map(p => ({
      name: p.name,
      location: p.location,
      address: p.address,
      province: p.province,
      city: p.city,
      area: p.area,
      street_id: p.street_id,
      telephone: p.telephone,
      detail: p.detail,
      uid: p.uid
    }))
  };
}

async function handlePlaceDetails(uid, scope) {
  const params = { uid };
  if (scope) params.scope = scope;
  
  const apiUrl = buildUrl('https://api.map.baidu.com/place/v2/detail', params);
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`Place details request failed: ${data.message || data.status}`);
  }

  const result = {
    uid: data.result.uid,
    name: data.result.name,
    location: data.result.location,
    address: data.result.address,
    province: data.result.province,
    city: data.result.city,
    area: data.result.area,
    street_id: data.result.street_id,
    detail: data.result.detail
  };

  if (data.result.detail_info) {
    result.detail_info = data.result.detail_info;
  }

  return result;
}

async function handleDistanceMatrix(origins, destinations, mode = 'driving') {
  const apiUrl = buildUrl(`https://api.map.baidu.com/routematrix/v2/${mode}`, {
    origins: origins.join('|'),
    destinations: destinations.join('|')
  });
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`Distance matrix request failed: ${data.msg || data.status}`);
  }

  return {
    results: data.result.map(row => ({
      elements: {
        duration: row.duration,
        distance: row.distance
      }
    }))
  };
}

async function handleDirections(origin, destination, mode = 'driving') {
  const apiUrl = buildUrl(`https://api.map.baidu.com/directionlite/v1/${mode}`, {
    origin,
    destination
  });
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`Directions request failed: ${data.msg || data.status}`);
  }

  return {
    routes: data.result.routes.map(route => ({
      distance: route.distance,
      duration: route.duration,
      steps: route.steps.map(step => ({ instructions: step.instruction }))
    }))
  };
}

async function handleWeather(districtId, location) {
  const params = { data_type: 'all', coordtype: 'bd09ll' };
  if (location) params.location = location;
  if (districtId) params.district_id = districtId;
  
  const apiUrl = buildUrl('https://api.map.baidu.com/weather/v1/', params);
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`Weather search failed: ${data.message || data.status}`);
  }

  return {
    location: data.result.location,
    now: data.result.now,
    forecasts: data.result.forecasts,
    forecast_hours: data.result.forecast_hours,
    indexes: data.result.indexes,
    alerts: data.result.alerts
  };
}

async function handleIPLocation(ip) {
  const apiUrl = buildUrl('https://api.map.baidu.com/location/ip', {
    ip,
    coor: 'bd09ll'
  });
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`IP address search failed: ${data.message || data.status}`);
  }

  return {
    formatted_address: data.address,
    address_detail: data.content.address_detail,
    point: data.content.point
  };
}

async function handleRoadTraffic(roadName, city, bounds, vertexes, center, radius) {
  let baseUrl = 'https://api.map.baidu.com';
  let params = {};

  if (roadName && city) {
    baseUrl += '/traffic/v1/road';
    params = { road_name: roadName, city };
  } else if (bounds) {
    baseUrl += '/traffic/v1/bound';
    params = { bounds };
  } else if (vertexes) {
    baseUrl += '/traffic/v1/polygon';
    params = { vertexes };
  } else if (center && radius) {
    baseUrl += '/traffic/v1/around';
    params = { center, radius };
  } else {
    throw new Error('Invalid parameters for road traffic query');
  }

  const apiUrl = buildUrl(baseUrl, params);
  const data = await httpGet(apiUrl);

  if (data.status !== 0) {
    throw new Error(`Road traffic search failed: ${data.message || data.status}`);
  }

  return {
    description: data.description,
    evaluation: data.evaluation,
    road_traffic: data.road_traffic
  };
}

async function handlePoiExtract(textContent) {
  // Step 1: Submit
  const submitParams = {
    text_content: textContent,
    id: '75274677',
    msg_type: 'text'
  };
  
  const submitData = await httpPost('https://api.map.baidu.com/api_mark/v1/submit', submitParams);

  if (submitData.status !== 0) {
    throw new Error(`Mark submit failed: ${submitData.message || submitData.status}`);
  }

  const mapId = submitData.result.map_id;

  // Step 2: Poll for result (max 20 seconds)
  const resultParams = { id: '75274677', map_id: mapId };
  const maxTime = 20000;
  const intervalTime = 1000;
  let elapsedTime = 0;

  async function checkResult() {
    const data = await httpPost('https://api.map.baidu.com/api_mark/v1/result', resultParams);
    return data.result ? data : null;
  }

  let data = await checkResult();
  while (!data && elapsedTime < maxTime) {
    await new Promise(r => setTimeout(r, intervalTime));
    elapsedTime += intervalTime;
    data = await checkResult();
  }

  if (!data) {
    throw new Error('POI result is null (timeout)');
  }

  const firstResult = data.result.data[0];
  return {
    jumpUrl: firstResult.link.jump_url,
    title: firstResult.link.title,
    desc: firstResult.link.desc,
    image: firstResult.link.image,
    poi: firstResult.link.poi
  };
}

// CLI Argument Parser
function parseArgs(args) {
  const result = { _: [], flags: {} };
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const nextArg = args[i + 1];
      if (nextArg && !nextArg.startsWith('--')) {
        result.flags[key] = nextArg;
        i++;
      } else {
        result.flags[key] = true;
      }
    } else if (args[i] === '--to') {
      result.flags.to = [];
      i++;
      while (i < args.length && !args[i].startsWith('--')) {
        result.flags.to.push(args[i]);
        i++;
      }
      i--;
    } else {
      result._.push(args[i]);
    }
  }
  return result;
}

// Main CLI
async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];

  if (!command) {
    console.log(`Baidu Map CLI Tool

Usage: BAIDU_MAP_API_KEY=your_key node cli.js <command> [args...]

Commands:
  geocode <address>                    - Convert address to coordinates
  reverse-geocode <lat> <lng>          - Convert coordinates to address
  search <query> [options]             - Search for places
    --region <region>                  - Search within a region
    --bounds <bounds>                  - Search within bounds
    --location <location>              - Search near location
  place-details <uid> [options]        - Get place details
    --scope <1|2>                      - Detail level (1=basic, 2=full)
  distance <origins...> --to <dests...> - Calculate distance matrix
    --mode <driving|walking|riding|motorcycle>
  directions <origin> <destination>    - Get directions
    --mode <driving|walking|riding|transit>
  weather [options]                    - Get weather info
    --districtId <id>                  - By district ID
    --location <lat,lng>               - By coordinates
  ip-location <ip>                     - Get location from IP
  road-traffic [options]               - Get road traffic info
    --road <name> --city <city>        - By road name and city
    --bounds <bounds>                  - By bounds
    --vertexes <vertexes>              - By polygon
    --center <center> --radius <m>     - By circle
  poi-extract <text>                   - Extract POI from text`);
    process.exit(0);
  }

  try {
    let result;

    switch (command) {
      case 'geocode': {
        const address = args._.slice(1).join(' ');
        if (!address) throw new Error('Address is required');
        result = await handleGeocode(address);
        break;
      }

      case 'reverse-geocode': {
        const lat = parseFloat(args._[1]);
        const lng = parseFloat(args._[2]);
        if (isNaN(lat) || isNaN(lng)) throw new Error('Valid latitude and longitude are required');
        result = await handleReverseGeocode(lat, lng);
        break;
      }

      case 'search': {
        const query = args._[1];
        if (!query) throw new Error('Query is required');
        result = await handlePlaceSearch(
          query,
          args.flags.region,
          args.flags.bounds,
          args.flags.location
        );
        break;
      }

      case 'place-details': {
        const uid = args._[1];
        if (!uid) throw new Error('UID is required');
        result = await handlePlaceDetails(uid, args.flags.scope);
        break;
      }

      case 'distance': {
        const toIndex = process.argv.indexOf('--to');
        if (toIndex === -1) throw new Error('--to flag is required');
        const origins = args._.slice(1);
        const destinations = args.flags.to;
        if (!origins.length || !destinations?.length) {
          throw new Error('Both origins and destinations are required');
        }
        result = await handleDistanceMatrix(origins, destinations, args.flags.mode);
        break;
      }

      case 'directions': {
        const origin = args._[1];
        const destination = args._[2];
        if (!origin || !destination) throw new Error('Origin and destination are required');
        result = await handleDirections(origin, destination, args.flags.mode);
        break;
      }

      case 'weather': {
        result = await handleWeather(args.flags.districtId, args.flags.location);
        break;
      }

      case 'ip-location': {
        const ip = args._[1];
        if (!ip) throw new Error('IP address is required');
        result = await handleIPLocation(ip);
        break;
      }

      case 'road-traffic': {
        result = await handleRoadTraffic(
          args.flags.road,
          args.flags.city,
          args.flags.bounds,
          args.flags.vertexes,
          args.flags.center,
          args.flags.radius ? parseInt(args.flags.radius) : undefined
        );
        break;
      }

      case 'poi-extract': {
        const text = args._.slice(1).join(' ');
        if (!text) throw new Error('Text content is required');
        result = await handlePoiExtract(text);
        break;
      }

      default:
        throw new Error(`Unknown command: ${command}`);
    }

    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

main();
