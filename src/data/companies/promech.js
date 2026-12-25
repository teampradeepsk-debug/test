// Every fact below comes from the company's existing website
// (promech-demo.netlify.app). Anything the source does not state is null and stays hidden.
const range = (name, items, extra = []) => [
  ['Range', items.join(', ')],
  ['Product lines', String(items.length)],
  ...extra,
]

export default {
  id: 'promech',
  name: 'Promech',
  nameLines: ['Promech', 'Machine Tools Pvt. Ltd.'],
  legalName: 'Promech Machine Tools Pvt. Ltd.',
  tagline: 'Propelling the growth',
  specialism: 'Industrial Lubrication & CNC Support',
  logoUrl: null, // Upload in the dashboard to replace the drawn mark
  accent: '#ED1C24',
  assembly: 'spindle',
  modelUrl: null, // A .glb here replaces the procedural spindle in the hero and showroom

  hero: {
    lines: ['Engineered', 'for precision.'],
    text: 'Industrial lubrication and CNC support for modern manufacturing.',
    primary: 'Explore Solutions',
    secondary: 'Request a Quote',
  },

  story: {
    scenes: [
      { title: ['Precision in', 'every component.'], text: 'A machine tool spindle: one shaft, held true by its bearings and kept alive by its lubricant.' },
      { title: ['Taken apart,', 'in order.'], text: 'Each component leaves along the axis it was assembled on.' },
      { title: ['Inside the', 'housing.'], text: 'The rotor turns the shaft, the shaft turns the tool. The bearings carry everything in between.' },
      { title: ['Lubricant, where', 'it is needed.'], text: 'Measured oil reaches each bearing through its own channel. The right product here decides how long the spindle lasts.' },
      { title: ['Keeping industry', 'in motion.'], text: 'Tell us the machine, and we will recommend what keeps it running.', cta: 'Request a Quote' },
    ],
    note: 'Illustrative model. Not an engineering simulation.',
  },

  about: {
    statement: 'Lubricants are sold as commodities. Machines do not run on commodities. They run on the right product for the application.',
    body: [
      'Promech was founded by engineers with extensive CNC machine service experience. They saw machines underperform, and avoidable maintenance pile up, because lubricants were chosen by price instead of by application.',
      'Promech Machine Tools helps industries improve machine performance, reduce downtime and optimise production with industrial lubricants, maintenance products, measuring systems and CNC support.',
      'Today the company delivers the right product, the technical guidance to use it, and dependable support for industrial customers.',
    ],
    image: 'images/wide.webp',
    imageAlt: 'Spindle components laid out in assembly order: tool holder, bearings, spacer, housing, shaft and gear',
    timeline: [
      { mark: '2011', title: 'Founded by service engineers', text: 'Promech begins in Chennai, started by engineers who had spent their careers servicing CNC machines.' },
      { mark: 'The gap', title: 'Commodity or solution', text: 'Lubricants were being treated as commodities. Machines underperformed and maintenance that could be avoided was not.' },
      { mark: 'The purpose', title: 'Improve the machine', text: 'Raise machine performance, reduce downtime and optimise production efficiency for the customer.' },
      { mark: 'The expertise', title: 'Hands-on field engineers', text: 'Products are matched to machinery type, production conditions and application by people with a CNC service background.' },
      { mark: 'The standard', title: 'Quality at every touchpoint', text: 'Process-driven customer handling, transparent pricing and consistent after-sales care.' },
      { mark: 'Today', title: 'Seven categories, one team', text: 'Authorised distribution of leading lubrication and maintenance brands, with 1200+ SKUs across the range.' },
    ],
    stats: [
      { value: 300, suffix: '+', label: 'Active customers' },
      { value: 1200, suffix: '+', label: 'SKUs available' },
      { since: 2011, suffix: '', label: 'Years of service' },
    ],
    brandsTitle: 'Authorised distributor',
    brands: ['Castrol', 'IPOL', 'Motul', 'Velvex', 'Wesaf'],
    whyTitle: 'Why industries prefer Promech',
    why: [
      { name: 'Solution-oriented approach', text: 'Products matched to your specific application needs.' },
      { name: 'Strong application knowledge', text: 'Deep understanding of industrial lubrication challenges.' },
      { name: 'Experienced field engineers', text: 'Hands-on CNC machine service background.' },
      { name: 'Fast and reliable support', text: 'Prompt response and consistent after-sales care.' },
      { name: 'Wide product availability', text: '1200+ SKUs across all major categories.' },
      { name: 'Ethical pricing standards', text: 'Transparent and fair pricing across all segments.' },
      { name: 'Process-driven customer handling', text: 'A structured approach that protects quality at every touchpoint.' },
    ],
    vision: null,
    mission: null,
    founder: null,
  },

  products: [
    {
      slug: 'industrial-lubricants', name: 'Industrial Lubricants', category: 'Lubrication', model: 'drum',
      description: 'Oils for the systems that keep a plant running, from hydraulic circuits to the cutting zone.',
      applications: ['Hydraulic systems', 'Gear boxes', 'Compressors', 'CNC machines'],
      specs: range('l', ['Hydraulic oils', 'Gear oils', 'Compressor oils', 'Turbine oils', 'Cutting oils', 'Metalworking fluids'], [['Supply', 'Bulk orders accepted']]),
    },
    {
      slug: 'greases', name: 'Greases', category: 'Lubrication', model: 'grease',
      description: 'Greases for heavy load, high temperature and food-grade duty, including specialty bearing grades.',
      applications: ['Rolling mills', 'High-speed spindles', 'Food processing lines'],
      specs: range('g', ['EP greases', 'High-temperature greases', 'Food grade greases', 'Bearing greases']),
    },
    {
      slug: 'aerosol-sprays', name: 'Aerosol Sprays', category: 'Maintenance', model: 'aerosol',
      description: 'Fast maintenance in a can: clean contacts, protect surfaces, strip grease.',
      applications: ['Electrical panels', 'Chain drives', 'Textile machinery'],
      specs: range('a', ['Contact cleaners', 'Silicone sprays', 'Anti-rust sprays', 'Degreasers', 'Maintenance sprays']),
    },
    {
      slug: 'specialty-chemicals', name: 'Specialty Chemicals', category: 'Process', model: 'canister',
      description: 'Process chemistry for cutting, heat treatment, wire drawing and surface preparation.',
      applications: ['Machining', 'Heat treatment', 'Wire drawing', 'Phosphating'],
      specs: range('c', ['Cutting fluids', 'Quenching oils', 'Wire drawing oils', 'Phosphating chemicals'], [['Formulation', 'Custom formulations on request']]),
    },
    {
      slug: 'automotive-lubricants', name: 'Automotive Lubricants', category: 'Automotive', model: 'bottle',
      description: 'Engine, gear and brake fluids with coolants and care products for fleets and workshops.',
      applications: ['Fleet maintenance', 'Assembly lines', 'Workshops'],
      specs: range('u', ['Engine oils', 'Gear oils', 'Brake fluids', 'Coolants', 'Auto care products']),
    },
    {
      slug: 'measuring-inspection', name: 'Measuring & Inspection Systems', category: 'Metrology', model: 'probe',
      description: 'Gauging and probing that confirms the part, and the tool, before the cut goes wrong.',
      applications: ['CNC machines', 'In-process gauging', 'Tool setting'],
      specs: range('m', ['Air gauges', 'Probe gauging', 'Tool presetters', 'Tool probing', 'Automation']),
    },
    {
      slug: 'oil-skimmers', name: 'Oil Skimmers for CNC Machines', category: 'Coolant care', model: 'skimmer',
      description: 'Tramp oil removal systems that improve coolant life and machining performance.',
      applications: ['CNC coolant tanks', 'Machining centres'],
      specs: range('s', ['Tramp oil skimmers', 'Coolant extenders', 'Performance systems']),
    },
  ],

  solutions: {
    title: 'Solutions designed around your machines.',
    text: 'We recommend products and maintenance solutions by machinery type, production conditions and application.',
    items: [
      { name: 'CNC Machines', text: 'Cutting oils, metalworking fluids, oil skimmers' },
      { name: 'Hydraulic Systems', text: 'Hydraulic oils' },
      { name: 'Gear Boxes', text: 'Gear oils' },
      { name: 'Compressors', text: 'Compressor oils' },
      { name: 'Chain Drives', text: 'Maintenance and silicone sprays' },
      { name: 'Electrical Panels', text: 'Contact cleaners' },
    ],
  },

  knowledge: {
    title: 'Practical knowledge for industrial teams.',
    text: 'Maintenance tips, lubrication practice and troubleshooting. Ask for any of these and an engineer will take you through it.',
    items: ['Optimising CNC coolant life: a guide to tramp oil removal', 'Choosing the right hydraulic oil: viscosity vs temperature', 'Preventative maintenance checklist for CNC spindles'],
  },

  services: [
    { name: 'Industrial Lubrication', image: 'images/oil.webp', text: 'Oils, greases and sprays recommended by machinery type, production conditions and application.' },
    { name: 'CNC Support', image: 'images/cnc.webp', text: 'Maintenance products and coolant care from a team with a hands-on CNC service background.' },
    { name: 'Application Guidance', image: 'images/gauge.webp', text: 'Product selection matched to your specific requirement, not to a price list.' },
    { name: 'Technical Site Visits', image: 'images/visit.webp', text: 'Schedule a visit and our engineers will look at the machine with you.' },
    { name: 'Custom & Bulk Supply', image: 'images/bulk.webp', text: 'Custom formulations and bulk orders, handled directly by the technical team.' },
  ],

  industries: [
    { name: 'Manufacturing', image: 'images/manufacturing.webp', text: 'Tailored lubricants and skimmers that support cutting speed, tool precision and cutting fluid life.', needs: ['Cutting fluids', 'Oil skimmers'] },
    { name: 'Automotive', image: 'images/automotive.webp', text: 'Motor oils and hydraulic fluids for high-pressure assembly lines and fleet wear.', needs: ['Engine oils', 'Hydraulic oils'] },
    { name: 'Textile', image: 'images/textile.webp', text: 'Bearing greases and anti-static sprays for high-speed spindles, reducing thread friction.', needs: ['Bearing greases', 'Aerosol sprays'] },
    { name: 'Food Processing', image: 'images/food.webp', text: 'Food-grade lubricants and high-temperature greases for sterile processing environments.', needs: ['Food grade greases'] },
    { name: 'Pharmaceuticals', image: 'images/pharma.webp', text: 'Specialty chemicals and maintenance sprays for strict cleanroom equipment tolerances.', needs: ['Specialty chemicals'] },
    { name: 'Steel', image: 'images/steel.webp', text: 'Heavy-duty EP greases and gear oils for rolling mills and high load-bearing systems.', needs: ['EP greases', 'Gear oils'] },
    { name: 'Cement', image: 'images/cement.webp', text: 'Ashless compressor oils and dust-resistant bearing lubricants for extreme particle environments.', needs: ['Compressor oils', 'Bearing greases'] },
    { name: 'Power Plants', image: 'images/power.webp', text: 'High thermal stability turbine oils and contact cleaners for continuous generator operation.', needs: ['Turbine oils', 'Contact cleaners'] },
  ],

  contact: {
    address: ['No 69/61, Thamarabarani Salai, I.C.F Colony', 'Ambattur, Chennai, Tamil Nadu 600058, India'],
    phones: ['+91 93808 29697', '+91 93400 29697'],
    email: 'support@promechtools.com',
    whatsapp: '+91 93808 29697', // First listed phone number. Confirm it is on WhatsApp.
    mapQuery: 'No 69/61, Thamarabarani Salai, I.C.F Colony, Ambattur, Chennai 600058',
    coordinates: null,
  },

  seo: {
    title: 'Promech Machine Tools | Industrial Lubrication & CNC Support, Chennai',
    description: 'Industrial lubricants, greases, sprays, specialty chemicals, measuring systems and oil skimmers with application guidance from CNC service engineers. Chennai, since 2011.',
    image: 'images/cnc.webp',
  },
}
