/* Rental gear. One line per item.
   photos  = pictures of the item (Drive links). The first one is the small picture on the list; the rest show when someone opens the item and flips through.
             PNG with a transparent background looks best (the item then floats on the page). A normal JPG works too.
             You can also use photo:"link" for just one picture.
   desc    = the longer description shown when someone clicks the item.
   includes= what comes in the box / with the rental.
   specs   = small label/value details (sensor, mount, battery...).
   addons  = ids of other items that go well with this one (they show as "Pairs well with").
   cat     = any category name you like (new names become new buttons automatically).
   booked  = true when the item is out or reserved. It stays visible but cannot be added to a rental list. Remove it (or write false) when it is free again.
   until   = optional, used with booked:true, shown as "Back Oct 25". Example: booked:true, until:"Oct 25" */
var GEAR = [
  // =====================================================
  // CAMERAS
  // =====================================================
  {
    id: "g1", cat: "Cameras", name: "Sony A6700 Body",
    spec: "APS-C mirrorless camera, 4K video, 10-bit recording",
    status: "owned", photos: ["1mg-iHjAV3kPYl3uz_EO5bXNk3Q6sp2ih", "1gJLNK1UqOlZEPSA_lPFrar3d_L5ti3KO", "1insU73OiXQ_YtRbqWFXwtFyYAv_jA7_U", "1EkVjRdttgYnZDTKjiAkP-lQWs7nowsbL", "1dpjVk1COrlVBJKr9tKcTmuzZfc0tAkPx"],
    desc: "A compact hybrid camera for cinematic video, portraits, events and content creation.",
    includes: ["Camera body", "Body cap", "Camera strap"],
    specs: [
      { k: "Sensor", v: "APS-C" },
      { k: "Video", v: "4K, 10-bit 4:2:2" },
      { k: "Mount", v: "Sony E-mount" }
    ],
    addons: [, "g32", "g33"]
  },
  {
    id: "g2", cat: "Cameras", name: "Sony A6400 Body",
    spec: "APS-C mirrorless camera, 4K video",
    status: "owned", photos: ["1d-5QyydgFa2KS_8LzpHThy5ZVz6cR8cG", "1yXDuuCy38WGt-ZIk0UqwA51wNKn65hjY", "1BVWXQcBzHjSAwvBa1g1ad4jn6VWb0vxZ", "1ncubhcsk1er2qq_0GYemuAsy7jUKTWQZ", "1_pS9QowflFDdQX1vY8TQh4SINVugmSAN"],
    desc: "A versatile mirrorless camera for portraits, events, photography and video production.",
    includes: ["Camera body", "Body cap", "Camera strap"],
    specs: [
      { k: "Sensor", v: "APS-C" },
      { k: "Video", v: "4K" },
      { k: "Mount", v: "Sony E-mount" }
    ],
    addons: [ "g32", "g33"]
  },
  {
    id: "g3", cat: "Cameras", name: "Sony A7 III Body",
    spec: "Full-frame mirrorless camera, 4K video",
    status: "suggested", photos: ["1uNVEIva7DC8El-PZ6L9a9lHUI6zAYm_v", "1QblbUmRMJg1_MwhNK7P52OEQX9Z6cxip", "1eRplf5ZNYbKtZAkLdyJ_uoVgyQ6436lx", "1zl_ObOKJqxbVqdqQR3MOvEITqdw2WBIi", "1jkLFdxGXE6IqxsCAWk4QiWFJoCvaCQOL"],
    desc: "A full-frame hybrid camera for portraits, weddings, events and professional photo and video work.",
    includes: ["Camera body", "Body cap", "Camera strap"],
    specs: [
      { k: "Sensor", v: "Full-frame" },
      { k: "Video", v: "4K" },
      { k: "Mount", v: "Sony E-mount" }
    ],
    addons: [ "g32", "g33"]
  },

  // =====================================================
  // LENSES
  // =====================================================
  {
    id: "g4", cat: "Lenses", name: "Sony E PZ 16-50mm f/3.5-5.6 OSS",
    spec: "APS-C power zoom lens with optical stabilization",
    status: "owned", photos: ["1-coU6b6VxfqWFmEP0vF_nKOyXdfZyYlS", "1A2_Rb5e9r5j7v0-i-SnkMGcq65aHrQE9", "1A2_Rb5e9r5j7v0-i-SnkMGcq65aHrQE9"],
    desc: "A lightweight everyday zoom for travel, casual portraits, events and general-purpose shooting.",
    includes: ["Lens", "Front cap", "Rear cap"],
    specs: [
      { k: "Focal length", v: "16-50mm" },
      { k: "Mount", v: "Sony E-mount APS-C" },
      { k: "Stabilization", v: "Optical SteadyShot" }
    ],
    addons: ["g34"],
    
  },
  {
    id: "g5", cat: "Lenses", name: "Sony E 50mm f/1.8 OSS",
    spec: "APS-C portrait prime with optical stabilization",
    status: "owned", photos: ["1DTN104vedw745SjZHpWzd8MbCXboJkBy"],
    desc: "A portrait-friendly prime for soft backgrounds, natural-looking perspective and low-light photography.",
    includes: ["Lens", "Front cap", "Rear cap", "Hood"],
    specs: [
      { k: "Focal length", v: "50mm" },
      { k: "Aperture", v: "f/1.8" },
      { k: "Stabilization", v: "Optical SteadyShot" }
    ],
    addons: ["g34"]
  },
  {
    id: "g6", cat: "Lenses", name: "Sigma 16mm f/1.4 DC DN Contemporary",
    spec: "Wide-angle APS-C prime lens",
    status: "suggested", photos: ["19r-rHsc6tQmYIu5oVu_MHjazHcooctrG"],
    desc: "A bright wide-angle lens for environmental portraits, interiors, vlogging and cinematic establishing shots.",
    includes: ["Lens", "Front cap", "Rear cap", "Hood"],
    specs: [
      { k: "Focal length", v: "16mm" },
      { k: "Aperture", v: "f/1.4" },
      { k: "Mount", v: "Sony E-mount" }
    ],
    addons: ["g34"],
    booked:true,
  },

  {
    id: "g9", cat: "Lenses", name: "Sigma 18-50mm f/2.8 DC DN Contemporary",
    spec: "Compact constant-aperture APS-C zoom",
    status: "suggested", photos: [],
    desc: "A bright everyday zoom for events, portraits, travel and video production without frequent lens changes.",
    includes: ["Lens", "Front cap", "Rear cap", "Hood"],
    specs: [
      { k: "Focal length", v: "18-50mm" },
      { k: "Aperture", v: "Constant f/2.8" },
      { k: "Mount", v: "Sony E-mount APS-C" }
    ],
    addons: ["g34"],
    booked:true,
  },
  {
    id: "g10", cat: "Lenses", name: "Sigma 23mm f/1.4 DC DN Contemporary",
    spec: "Wide-normal APS-C prime lens",
    status: "suggested", photos: [],
    desc: "A fast prime for documentary-style filming, street photography, environmental portraits and everyday storytelling.",
    includes: ["Lens", "Front cap", "Rear cap", "Hood"],
    specs: [
      { k: "Focal length", v: "23mm" },
      { k: "Aperture", v: "f/1.4" },
      { k: "Mount", v: "Sony E-mount" }
    ],
    addons: ["g34"],
    booked:true,
  },
  {
    id: "g11", cat: "Lenses", name: "Sigma 30mm f/1.4 DC DN Contemporary",
    spec: "Fast standard prime for APS-C cameras",
    status: "suggested", photos: [],
    desc: "A standard-angle prime for natural perspectives, portraits and available-light shooting.",
    includes: ["Lens", "Front cap", "Rear cap", "Hood"],
    specs: [
      { k: "Focal length", v: "30mm" },
      { k: "Aperture", v: "f/1.4" },
      { k: "Mount", v: "Sony E-mount" }
    ],
    addons: ["g34"],
    booked:true,
  },
  {
    id: "g12", cat: "Lenses", name: "Sigma 28-70mm f/2.8 DG DN Contemporary",
    spec: "Full-frame standard zoom lens",
    status: "suggested", photos: [],
    desc: "A versatile full-frame zoom for weddings, events, portraits and professional hybrid production.",
    includes: ["Lens", "Front cap", "Rear cap", "Hood"],
    specs: [
      { k: "Focal length", v: "28-70mm" },
      { k: "Aperture", v: "Constant f/2.8" },
      { k: "Mount", v: "Sony E-mount full-frame" }
    ],
    addons: ["g34"],
    booked:true,
  },
  {
    id: "g13", cat: "Lenses", name: "Sigma 85mm f/1.4 DG DN Art",
    spec: "Full-frame portrait prime lens",
    status: "suggested", photos: [],
    desc: "A premium portrait lens for close-up photography, controlled backgrounds and elegant subject separation.",
    includes: ["Lens", "Front cap", "Rear cap", "Hood"],
    specs: [
      { k: "Focal length", v: "85mm" },
      { k: "Aperture", v: "f/1.4" },
      { k: "Mount", v: "Sony E-mount full-frame" }
    ],
    addons: ["g34"],
    booked:true,
  },

  // =====================================================
  // CONTINUOUS LIGHTING
  // =====================================================
  {
    id: "g14", cat: "Lighting", name: "Litemons LA150R RGB",
    spec: "RGB COB continuous LED light",
    status: "owned", photos: ["1wuU4Pl9x47nTHfVXI83sbRdxO3H8cTEi", "1Zu2fO7Yu19pDbPIbc2YukY8HCHXhLPGS", "1t9FtbPtN26ih5S53VTd6DdP0zkNA2S5s", "16tNOeEHrjhD_5Ag43QqU7T0rKtXotdWS"],
    desc: "A versatile RGB key or accent light for portraits, creative video, interviews and controlled lighting setups.",
    includes: ["Light head", "Reflector", "Power supply", "Power cable"],
    specs: [
      { k: "Output", v: "150W class" },
      { k: "Colour", v: "RGB" },
      { k: "Mount", v: "Bowens-compatible modifier support with appropriate adapter" }
    ],
    addons: ["g31","g24", "g25", "g26"]
  },
  {
    id: "g15", cat: "Lighting", name: "Godox SL60IIBi",
    spec: "Bi-colour COB continuous LED light",
    status: "suggested", photos: [],
    desc: "A practical continuous light for interviews, product photography, portraits and small video productions.",
    includes: ["Light head", "Reflector", "Power cable"],
    specs: [
      { k: "Colour", v: "Bi-colour" },
      { k: "Mount", v: "Bowens-compatible" },
      { k: "Use", v: "Photo and video" }
    ],
    addons: ["g24", "g25", "g26"],
    booked:true,
  },
  {
    id: "g16", cat: "Lighting", name: "Godox ML60IIBi",
    spec: "Portable bi-colour LED light",
    status: "suggested", photos: [],
    desc: "A compact, portable light for location shoots, interviews and small creative setups.",
    includes: ["Light head", "Reflector", "Power accessories"],
    specs: [
      { k: "Colour", v: "Bi-colour" },
      { k: "Design", v: "Portable compact light" }
    ],
    addons: ["g24", "g25"],
    booked:true,
  },
  {
    id: "g17", cat: "Lighting", name: "Godox KNOWLED M300Bi",
    spec: "Professional bi-colour COB LED light",
    status: "suggested", photos: [],
    desc: "A higher-output lighting option for larger interview setups, productions and controlled location lighting.",
    includes: ["Light head", "Controller", "Reflector", "Power cable"],
    specs: [
      { k: "Output", v: "300W class" },
      { k: "Colour", v: "Bi-colour" },
      { k: "Use", v: "Professional continuous lighting" }
    ],
    addons: ["g24", "g25", "g26"],
    booked:true,
  },

  // =====================================================
  // FLASH / SPEEDLIGHTS
  // =====================================================
  {
    id: "g18", cat: "Flash", name: "Godox TT600 Speedlite",
    spec: "Manual hot-shoe flash with built-in radio receiver",
    status: "owned", photos: ["1wsG-Uz8OpL3U0_w3CDww_2pjIbB3UIpM", "1v5fhirmQVXxMGNo0a8XQsvHQBRDs45WN", "1OcCeOnXCCImECS-67SZExikJI0OjrLaL", "1p6ZYcRB-1NT-oRAXXSS_0rfiOotyNuOm"],
    desc: "A manual speedlight for portraits, off-camera flash, creative lighting and studio-style setups.",
    includes: ["Speedlight", "Flash stand", "Protective case"],
    specs: [
      { k: "Flash control", v: "Manual" },
      { k: "Wireless", v: "Godox 2.4GHz radio receiver" },
      { k: "Use", v: "On-camera or off-camera flash" }
    ],
    addons: ["g19", "g20", "g21", "g27"]
  },
  {
    id: "g19", cat: "Flash", name: "Godox V1Pro-S",
    spec: "Round-head TTL speedlight for Sony",
    status: "suggested", photos: [],
    desc: "A round-head speedlight for portrait sessions, events and flexible on-camera or wireless flash work.",
    includes: ["Flash", "Battery", "Charger", "Protective case"],
    specs: [
      { k: "System", v: "Sony-compatible TTL" },
      { k: "Head", v: "Round flash head" },
      { k: "Wireless", v: "Godox X system" }
    ],
    addons: ["g19", "g20", "g21", "g27"],
    booked:true,
  },
  {
    id: "g20", cat: "Flash", name: "Godox TT685II-S",
    spec: "TTL speedlight for Sony cameras",
    status: "suggested", photos: [],
    desc: "A TTL-capable flash for event photography, portraits and automatic exposure workflows.",
    includes: ["Speedlight", "Flash stand", "Protective case"],
    specs: [
      { k: "System", v: "Sony-compatible TTL" },
      { k: "Power", v: "4 x AA batteries" },
      { k: "Wireless", v: "Godox X system" }
    ],
    addons: ["g19", "g20", "g21", "g27"],
    booked:true,
  },
  {
    id: "g21", cat: "Flash", name: "Godox AD200Pro II",
    spec: "Portable 200Ws TTL-capable off-camera flash",
    status: "suggested", photos: [],
    desc: "A compact battery-powered flash for portraits, location shoots and more powerful off-camera lighting.",
    includes: ["Flash unit", "Flash head accessories", "Battery", "Charger"],
    specs: [
      { k: "Power", v: "200Ws class" },
      { k: "System", v: "Godox X wireless system" },
      { k: "Use", v: "Off-camera flash" }
    ],
    addons: ["g19", "g20", "g21", "g27"],
    booked:true,
  },

  // =====================================================
  // FLASH TRIGGERS
  // =====================================================
  {
    id: "g22", cat: "Flash Triggers", name: "Godox XPro II-S",
    spec: "Wireless flash trigger for Sony",
    status: "owned", photos: ["1wm2NUhkIrEM-jQLisKlzoEr_kbI7L2Tt", "10O9K62_YZpGG0GklI0qbQKRu53plCq1W", "1L5ke84SkiyXi7n18MYkPd7JueGeeLFqq"],
    desc: "A dedicated transmitter for controlling compatible Godox X-system flashes from Sony cameras.",
    includes: ["Flash trigger", "Protective case"],
    specs: [
      { k: "System", v: "Godox X 2.4GHz" },
      { k: "Camera", v: "Sony-compatible version" },
      { k: "Control", v: "Wireless flash groups and channels" }
    ],
    addons: ["g18", "g19", "g20", "g21"],
  
  },
  {
    id: "g23", cat: "Flash Triggers", name: "Godox X2T-S",
    spec: "Compact wireless flash trigger for Sony",
    status: "suggested", photos: [],
    desc: "A compact transmitter for controlling compatible Godox flashes in studio and location setups.",
    includes: ["Flash trigger", "Protective case"],
    specs: [
      { k: "System", v: "Godox X 2.4GHz" },
      { k: "Camera", v: "Sony-compatible version" }
    ],
    addons: ["g18", "g19", "g20", "g21"],
    booked:true, 
  },

  // =====================================================
  // LIGHTING MODIFIERS
  // =====================================================
  {
    id: "g24", cat: "Lighting Modifiers", name: "Godox SB-FW95 Octagon Softbox",
    spec: "95cm octagonal Bowens-mount softbox with grid",
    status: "owned", photos: ["1rO6YrqIBBORlvKuq1h7fgc1zmGCWC-Pj", "18zxE_JkH-VJNhw7VJ55u87lhQWhkourR","14S-JSQbBYBZf-DAR7csIwaQCBPgXJnf-", "16u1FoYB6XsksHhacN_WO8daRfJ2EIlIu", "1r12WuuKYZFN2b1tSzzL2uTS-7TX9TNNL"],
    desc: "A soft, flattering light modifier for portraits, interviews and controlled key lighting.",
    includes: ["95cm octagonal softbox", "Bowens mount ring", "Grid"],
    specs: [
      { k: "Shape", v: "Octagonal" },
      { k: "Size", v: "95cm" },
      { k: "Mount", v: "Bowens" }
    ],
    addons: ["g14", "g15", "g17", "g25", "g26"],
  },
  {
    id: "g25", cat: "Lighting Modifiers", name: "Godox 60 x 90cm Softbox",
    spec: "Rectangular Bowens-mount softbox",
    status: "suggested", photos: [],
    desc: "A rectangular softbox for directional portrait lighting, interviews and product photography.",
    includes: ["Softbox", "Diffusion panels", "Bowens mount ring"],
    specs: [
      { k: "Shape", v: "Rectangular" },
      { k: "Size", v: "60 x 90cm" },
      { k: "Mount", v: "Bowens" }
    ],
    addons: ["g14", "g15", "g17"],
    booked:true,
  },
  {
    id: "g26", cat: "Lighting Modifiers", name: "Godox 120cm Parabolic Umbrella",
    spec: "Large photographic umbrella for broad soft light",
    status: "suggested", photos: [],
    desc: "A large umbrella modifier for soft portrait lighting and quick lighting setups.",
    includes: ["Umbrella", "Carry sleeve"],
    specs: [
      { k: "Type", v: "Photographic umbrella" },
      { k: "Size", v: "120cm class" }
    ],
    addons: ["g14", "g15", "g17"],
    booked:true,
  },
  {
    id: "g27", cat: "Lighting Modifiers", name: "Godox S2 Speedlite Bracket",
    spec: "Bowens-compatible bracket for speedlights",
    status: "suggested", photos: [],
    desc: "Mount compatible speedlights into Bowens-style softboxes and other modifiers.",
    includes: ["S2 bracket", "Mounting hardware"],
    specs: [
      { k: "Use", v: "Speedlight modifier mounting" },
      { k: "Mount", v: "Bowens accessory support" }
    ],
    addons: ["g18", "g19", "g20", "g21"]
  },
  {
    id: "g28", cat: "Lighting Modifiers", name: "5-in-1 Reflector",
    spec: "Collapsible reflector and diffuser",
    status: "suggested", photos: [],
    desc: "A lightweight tool for filling shadows, bouncing light and softening direct sunlight.",
    includes: ["Collapsible reflector", "Carry bag"],
    specs: [
      { k: "Function", v: "Reflector and diffuser" },
      { k: "Use", v: "Portrait and location photography" }
    ],
    addons: []
  },

  // =====================================================
  // AUDIO
  // =====================================================
  {
    id: "g29", cat: "Audio", name: "DJI Mic 2",
    spec: "Wireless microphone system with onboard recording",
    status: "suggested", photos: [],
    desc: "A wireless audio system for interviews, vlogs, events and dialogue-focused video production.",
    includes: ["Transmitters and receiver according to kit", "Charging accessories", "Cables"],
    specs: [
      { k: "Audio", v: "Wireless digital audio" },
      { k: "Recording", v: "Internal recording on supported transmitters" },
      { k: "Use", v: "Interviews and video production" }
    ],
    addons: ["g35", "g36"],
    booked:true,
  },
  {
    id: "g30", cat: "Audio", name: "DJI Mic Mini",
    spec: "Compact wireless microphone system",
    status: "suggested", photos: [],
    desc: "A small, lightweight wireless microphone system for creators, interviews and mobile video shoots.",
    includes: ["Transmitters and receiver according to kit", "Charging accessories", "Cables"],
    specs: [
      { k: "Design", v: "Compact wireless system" },
      { k: "Use", v: "Content creation and interviews" }
    ],
    addons: ["g35", "g36"],
    booked:true,
  },

  // =====================================================
  // SUPPORT & STABILIZATION
  // =====================================================
  {
    id: "g31", cat: "Support & Stabilization", name: "K&F Concept Heavy-Duty Stainless Steel Light Stand",
    spec: "Heavy-duty adjustable light stand",
    status: "owned", photos: ["1QK6-Ggmqe5es6J2AkRMD7-MHn5qzWYAg","1-wM8I9VGTRPrIKA2jT8tXpg21BlOqx-A"],
    desc: "A sturdy support for compatible lighting equipment and modifiers on location or in the studio.",
    includes: ["Light stand"],
    specs: [
      { k: "Construction", v: "Stainless steel" },
      { k: "Use", v: "Lighting support" }
    ],
    addons: ["g24", "g25", "g26", "g28"]
  },
  {
    id: "g32", cat: "Support & Stabilization", name: "Video Tripod with Fluid Head",
    spec: "Tripod for controlled pans and tilts",
    status: "suggested", photos: [],
    desc: "A video support for locked-off interviews, smooth camera movements and stable event coverage.",
    includes: ["Tripod", "Fluid head", "Quick-release plate"],
    specs: [
      { k: "Head", v: "Fluid video head" },
      { k: "Use", v: "Video production" }
    ],
    addons: [],
    booked:true,
  },
  {
    id: "g33", cat: "Support & Stabilization", name: "DJI RS 4 Mini",
    spec: "Compact 3-axis camera gimbal",
    status: "suggested", photos: [],
    desc: "A compact stabilizer for smooth handheld tracking shots, walk-and-talk sequences and event videos.",
    includes: ["Gimbal", "Quick-release plates", "Tripod grip", "Cables"],
    specs: [
      { k: "Stabilization", v: "3-axis" },
      { k: "Use", v: "Compatible mirrorless camera setups" }
    ],
    addons: [],
    booked:true,
  },
  {
    id: "g34", cat: "Support & Stabilization", name: "Lens Filter Set",
    spec: "Protective, ND or variable ND filters",
    status: "suggested", photos: [],
    desc: "Filters for protecting lenses or controlling exposure in bright conditions. Exact filter sizes must match the lens.",
    includes: ["Filters in selected set", "Protective cases"],
    specs: [
      { k: "Type", v: "Specify available filter types" },
      { k: "Fit", v: "Lens-specific filter diameter" }
    ],
    addons: [],
    booked:true,
  },
  {
    id: "g35", cat: "Support & Stabilization", name: "Microphone Boom Pole",
    spec: "Adjustable boom pole for dialogue recording",
    status: "suggested", photos: [],
    desc: "A support for positioning a compatible microphone just outside the camera frame.",
    includes: ["Boom pole"],
    specs: [
      { k: "Use", v: "Location audio recording" }
    ],
    addons: ["g29", "g30"],
    booked:true,
  },
  {
    id: "g36", cat: "Support & Stabilization", name: "Cold Shoe and Mounting Kit",
    spec: "Accessory mounts for compatible camera rigs",
    status: "suggested", photos: [],
    desc: "Mounting accessories for attaching compatible microphones, receivers and small production equipment.",
    includes: ["Mounting accessories according to kit"],
    specs: [
      { k: "Use", v: "Camera rig accessories" }
    ],
    addons: ["g29", "g30"],
    booked:true,
  },

  // =====================================================
  // DRONES & REMOTES
  // =====================================================
  {
    id: "g37", cat: "Drones", name: "DJI Mavic 3",
    spec: "Camera drone, exact model and configuration to be confirmed",
    status: "suggested", photos: ["11U2ulSmXWKkOY8VbFXcjFMnHVPc372-b", "1N8wc5GxNHXiz65NsbE2cZSZGDdC9lpiN", "1NE1VW8HDTimQCtX-M5S7M7heRt6Dpv1S"],
    desc: "Aerial photography and cinematic video platform for establishing shots, landscapes and productions where authorized.",
    includes: ["Drone", "Controller and batteries according to confirmed kit"],
    specs: [
      { k: "Camera", v: "Depends on exact Mavic 3 model" },
      { k: "Use", v: "Aerial photo and video" }
    ],
    addons: ["g39", "g40", "g41"],
    booked:true,
  },
  {
    id: "g38", cat: "Drones", name: "DJI Air 3S",
    spec: "Dual-camera aerial photography drone",
    status: "suggested", photos: ["1vR3H1VJj16nCM9UOTtZMdMO51B2InNQ_", "1ZpO-XdJM4XcEJBfffAGjwbvF_XLP3lXK", "1ntQYF5q0r06jFG1jLVTpltZ1_rdFURqb", "13BmajlPzLN8kjNtPGmSvpdQEPuvGkCN9"],
    desc: "A compact aerial camera platform for travel films, cinematic establishing shots and landscape photography.",
    includes: ["Drone", "Controller and batteries according to confirmed kit"],
    specs: [
      { k: "Camera", v: "Dual-camera system" },
      { k: "Use", v: "Aerial photo and video" }
    ],
    addons: ["g39", "g40", "g41"],
    booked:true,
  },
  {
    id: "g39", cat: "Drone Accessories", name: "DJI RC 2",
    spec: "Remote controller with built-in display",
    status: "suggested", photos: ["193Ze-DaMqCDArk0Ue_W3aHx9-EQwPPJO", "1d8RfTbihGa6phfvPgHmX2BaKzJTkW866"],
    desc: "A dedicated display-equipped controller for compatible DJI aircraft.",
    includes: ["Remote controller", "Charging cable"],
    specs: [
      { k: "Display", v: "Built-in screen" },
      { k: "Compatibility", v: "Selected DJI aircraft only" }
    ],
    addons: ["g40", "g41"],
    booked:true,
  },
  {
    id: "g40", cat: "Drone Accessories", name: "Drone Intelligent Flight Battery",
    spec: "Compatible replacement or spare flight battery",
    status: "suggested", photos: [],
    desc: "A spare flight battery for extending aerial shooting sessions. Exact model must match the aircraft.",
    includes: ["Flight battery"],
    specs: [
      { k: "Compatibility", v: "Aircraft-specific" }
    ],
    addons: [],
    booked:true,
  },
  {
    id: "g41", cat: "Drone Accessories", name: "Drone ND Filter Set",
    spec: "ND filters for compatible drone cameras",
    status: "suggested", photos: [],
    desc: "Control shutter speed and exposure when filming in bright outdoor conditions.",
    includes: ["ND filters", "Protective case"],
    specs: [
      { k: "Type", v: "ND filter set" },
      { k: "Fit", v: "Drone-camera specific" }
    ],
    addons: [],
    booked:true,
  },

  // =====================================================
  // BATTERIES, POWER & ADD-ONS
  // =====================================================
  {
    id: "g42", cat: "Batteries & Power", name: "Sony NP-FW50 Battery",
    spec: "Rechargeable battery for compatible Sony cameras",
    status: "owned", photos: ["1d-5QyydgFa2KS_8LzpHThy5ZVz6cR8cG"],
    desc: "A spare battery for compatible camera bodies. Confirm camera compatibility before booking.",
    includes: ["Battery"],
    specs: [
      { k: "Type", v: "NP-FW50" },
      { k: "Compatibility", v: "Sony A6400 and other compatible models" }
    ],
    addons: []
  },
  {
    id: "g43", cat: "Batteries & Power", name: "Sony NP-FZ100 Battery",
    spec: "Rechargeable battery for compatible Sony cameras",
    status: "suggested", photos: [],
    desc: "A spare battery for compatible newer Sony camera bodies.",
    includes: ["Battery"],
    specs: [
      { k: "Type", v: "NP-FZ100" },
      { k: "Compatibility", v: "Sony A6700 and other compatible models" }
    ],
    addons: []
  },
  {
    id: "g44", cat: "Batteries & Power", name: "Panasonic Eneloop AAA Rechargeable Batteries",
    spec: "Rechargeable AAA batteries for compatible accessories",
    status: "suggested", photos: [],
    desc: "Reusable AAA batteries for compatible triggers, remotes and small accessories.",
    includes: ["AAA rechargeable batteries"],
    specs: [
      { k: "Size", v: "AAA" },
      { k: "Type", v: "Rechargeable Ni-MH" }
    ],
    addons: []
  },
  {
    id: "g45", cat: "Batteries & Power", name: "AA Alkaline Battery Set",
    spec: "Disposable AA batteries for compatible equipment",
    status: "suggested", photos: [],
    desc: "A spare battery set for speedlights and other compatible equipment.",
    includes: ["AA batteries"],
    specs: [
      { k: "Size", v: "AA" },
      { k: "Type", v: "Alkaline" }
    ],
    addons: []
  },
  {
    id: "g46", cat: "Batteries & Power", name: "AAA Alkaline Battery Set",
    spec: "Disposable AAA batteries for compatible accessories",
    status: "suggested", photos: [],
    desc: "A spare battery set for compatible small accessories and electronic equipment.",
    includes: ["AAA batteries"],
    specs: [
      { k: "Size", v: "AAA" },
      { k: "Type", v: "Alkaline" }
    ],
    addons: []
  },
  {
    id: "g47", cat: "Batteries & Power", name: "USB-C Charging Cable",
    spec: "Charging and data cable for compatible devices",
    status: "suggested", photos: [],
    desc: "A spare cable for compatible cameras, audio equipment, controllers and accessories.",
    includes: ["USB-C cable"],
    specs: [
      { k: "Connector", v: "USB-C; device compatibility varies" }
    ],
    addons: []
  },
  {
    id: "g48", cat: "Accessories", name: "Camera Cleaning Kit",
    spec: "Basic lens and camera cleaning accessories",
    status: "suggested", photos: [],
    desc: "Cleaning accessories for routine care of camera bodies and lenses.",
    includes: ["Cleaning blower", "Microfiber cloth", "Lens brush"],
    specs: [
      { k: "Use", v: "Camera and lens maintenance" }
    ],
    addons: []
  },
  {
    id: "g49", cat: "Accessories", name: "128GB Memory Card",
    spec: "High-speed memory card for compatible cameras",
    status: "suggested", photos: [],
    desc: "Additional recording media for compatible camera bodies. Capacity and speed class depend on the available card.",
    includes: ["Memory card"],
    specs: [
      { k: "Type", v: "SD card" },
      { k: "Capacity", v: "Specify actual card capacity" }
    ],
    addons: [],
    booked:true,
  },
  {
    id: "g50", cat: "Accessories", name: "Camera Cage and Top Handle",
    spec: "Rigging accessories for compatible camera bodies",
    status: "suggested", photos: [],
    desc: "Mounting points for compatible accessories and improved handling during video production.",
    includes: ["Cage", "Top handle if included"],
    specs: [
      { k: "Compatibility", v: "Camera-specific" }
    ],
    addons: []
  }
];
/* GEAR SETTINGS (optional)
   Categories are made automatically from the  cat:"..."  of your items. Write any new name and it appears as a button on the Rental page
   and on the Home page. No other change is needed.
   GEAR_CAT_ORDER = the order of the buttons. Put names here in the order you want. Any category not listed goes after them, in the order it first appears.
   GEAR_SHOW_STATUS = only show items whose status is in this list, e.g. ["owned"]. Leave [] to show everything (items with no status always show). */
var GEAR_CAT_ORDER = [];
var GEAR_SHOW_STATUS = [];
