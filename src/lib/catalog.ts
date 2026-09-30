/**
 * A small built-in catalogue of common B.Tech subjects and their core topics,
 * so students can tap instead of typing out their syllabus.
 * It doesn't need to match every university — anything can still be added by hand.
 */

export interface CatalogSubject {
  code: string
  name: string
  credits: number
  topics: string[]
}

export const BRANCHES = [
  { id: 'cse', label: 'CSE' },
  { id: 'it', label: 'IT' },
  { id: 'ece', label: 'ECE' },
  { id: 'eee', label: 'EEE' },
  { id: 'mech', label: 'Mech' },
  { id: 'civil', label: 'Civil' },
] as const

export type BranchId = (typeof BRANCHES)[number]['id']

const s = (code: string, name: string, credits: number, topics: string[]): CatalogSubject => ({ code, name, credits, topics })

const FIRST_YEAR: CatalogSubject[] = [
  s('M1', 'Engineering Mathematics', 4, ['Matrices & rank', 'Eigenvalues & eigenvectors', 'Differential calculus', 'Partial derivatives', 'Multiple integrals', 'Ordinary differential equations', 'Laplace transforms']),
  s('PHY', 'Engineering Physics', 3, ['Wave optics', 'Interference & diffraction', 'Lasers', 'Fibre optics', 'Quantum mechanics basics', 'Semiconductors', 'Magnetic materials']),
  s('CHEM', 'Engineering Chemistry', 3, ['Water treatment', 'Electrochemistry', 'Corrosion', 'Polymers', 'Fuels & combustion', 'Spectroscopy']),
  s('PPS', 'Programming in C', 3, ['Data types & operators', 'Control statements', 'Arrays & strings', 'Functions & recursion', 'Pointers', 'Structures & unions', 'File handling']),
  s('BEE', 'Basic Electrical Engineering', 3, ['DC circuits', 'AC fundamentals', 'Three-phase systems', 'Transformers', 'DC machines', 'Electrical safety']),
  s('EG', 'Engineering Graphics', 2, ['Projections of points & lines', 'Projections of planes', 'Projections of solids', 'Sections of solids', 'Isometric views']),
  s('ENG', 'English Communication', 2, ['Reading comprehension', 'Technical writing', 'Email & letters', 'Presentations', 'Group discussion']),
]

const CSE: Record<number, CatalogSubject[]> = {
  2: [
    s('DS', 'Data Structures', 4, ['Arrays & linked lists', 'Stacks & queues', 'Trees & BST', 'Heaps', 'Hashing', 'Graphs', 'Sorting algorithms']),
    s('DM', 'Discrete Mathematics', 3, ['Logic & proofs', 'Sets & relations', 'Functions', 'Combinatorics', 'Recurrence relations', 'Graph theory']),
    s('DLD', 'Digital Logic Design', 3, ['Number systems', 'Boolean algebra', 'K-maps', 'Combinational circuits', 'Flip-flops', 'Counters & registers']),
    s('COA', 'Computer Organization', 3, ['Instruction formats', 'Addressing modes', 'ALU design', 'Pipelining', 'Memory hierarchy', 'Cache mapping', 'I/O organisation']),
    s('OOP', 'Object Oriented Programming (Java)', 3, ['Classes & objects', 'Inheritance', 'Polymorphism', 'Interfaces', 'Exception handling', 'Multithreading', 'Collections']),
    s('PS', 'Probability & Statistics', 3, ['Probability axioms', 'Bayes’ theorem', 'Random variables', 'Binomial & Poisson', 'Normal distribution', 'Hypothesis testing']),
  ],
  3: [
    s('DBMS', 'Database Management Systems', 4, ['ER model', 'Relational model', 'SQL joins', 'Nested subqueries', 'Functional dependencies', 'Normalization', 'Transactions & ACID', 'Concurrency control']),
    s('OS', 'Operating Systems', 4, ['Process states', 'CPU scheduling', 'Threads', 'Semaphores', 'Deadlocks', 'Paging', 'Page replacement', 'File systems']),
    s('CN', 'Computer Networks', 4, ['OSI vs TCP/IP', 'Framing & error detection', 'Sliding window', 'IPv4 & subnetting', 'Routing algorithms', 'TCP & UDP', 'Congestion control']),
    s('DAA', 'Design & Analysis of Algorithms', 3, ['Asymptotic notation', 'Master theorem', 'Divide & conquer', 'Greedy algorithms', 'Dynamic programming', 'Graph algorithms', 'NP-completeness']),
    s('SE', 'Software Engineering', 3, ['SDLC models', 'Agile & Scrum', 'Requirements & SRS', 'UML diagrams', 'Testing levels', 'Software metrics']),
    s('TOC', 'Theory of Computation', 3, ['DFA & NFA', 'Regular expressions', 'Pumping lemma', 'Context-free grammars', 'Pushdown automata', 'Turing machines']),
    s('CD', 'Compiler Design', 3, ['Lexical analysis', 'Parsing (LL/LR)', 'Syntax-directed translation', 'Intermediate code', 'Code optimisation', 'Code generation']),
    s('WT', 'Web Technologies', 3, ['HTML & CSS', 'JavaScript', 'DOM & events', 'HTTP & REST', 'Node.js basics', 'Databases on the web']),
  ],
  4: [
    s('ML', 'Machine Learning', 3, ['Linear regression', 'Logistic regression', 'Decision trees', 'SVM', 'Clustering', 'Neural networks', 'Model evaluation']),
    s('AI', 'Artificial Intelligence', 3, ['Search strategies', 'Heuristic search', 'Knowledge representation', 'Planning', 'Uncertainty', 'Expert systems']),
    s('CC', 'Cloud Computing', 3, ['Service models', 'Virtualisation', 'Containers', 'Cloud storage', 'Security in the cloud']),
    s('IS', 'Information Security', 3, ['Classical ciphers', 'Symmetric encryption', 'RSA', 'Hashing & MACs', 'Digital signatures', 'Network security']),
    s('BDA', 'Big Data Analytics', 3, ['Hadoop & HDFS', 'MapReduce', 'Spark', 'NoSQL databases', 'Stream processing']),
  ],
}

const ECE: Record<number, CatalogSubject[]> = {
  2: [
    s('SS', 'Signals & Systems', 4, ['Signal classification', 'LTI systems', 'Convolution', 'Fourier series', 'Fourier transform', 'Z-transform']),
    s('NT', 'Network Theory', 3, ['Mesh & nodal analysis', 'Network theorems', 'Transient response', 'Two-port networks', 'Resonance']),
    s('EDC', 'Electronic Devices & Circuits', 4, ['PN junction diode', 'Rectifiers', 'BJT biasing', 'FET & MOSFET', 'Small-signal models']),
    s('DE', 'Digital Electronics', 3, ['Boolean algebra', 'K-maps', 'Multiplexers', 'Flip-flops', 'Counters', 'Logic families']),
    s('M3', 'Engineering Mathematics III', 3, ['Complex variables', 'Fourier series', 'Partial differential equations', 'Numerical methods']),
  ],
  3: [
    s('AC', 'Analog Circuits', 4, ['Feedback amplifiers', 'Oscillators', 'Op-amp basics', 'Op-amp applications', 'Filters']),
    s('COMM', 'Communication Systems', 4, ['Amplitude modulation', 'Frequency modulation', 'Sampling', 'PCM', 'Digital modulation', 'Noise']),
    s('EMW', 'Electromagnetic Waves', 3, ['Vector calculus', 'Maxwell’s equations', 'Wave propagation', 'Transmission lines', 'Waveguides']),
    s('MPMC', 'Microprocessors & Microcontrollers', 3, ['8085 architecture', '8086 architecture', 'Instruction set', 'Interfacing', '8051 microcontroller']),
    s('CS', 'Control Systems', 3, ['Transfer functions', 'Block diagrams', 'Time response', 'Root locus', 'Bode plot', 'Stability']),
    s('DSP', 'Digital Signal Processing', 3, ['DFT & FFT', 'IIR filters', 'FIR filters', 'Multirate DSP']),
  ],
  4: [
    s('VLSI', 'VLSI Design', 3, ['MOS fabrication', 'CMOS inverter', 'Combinational logic', 'Sequential logic', 'Verilog basics']),
    s('AWP', 'Antennas & Wave Propagation', 3, ['Antenna parameters', 'Dipoles', 'Arrays', 'Wave propagation modes']),
    s('ES', 'Embedded Systems', 3, ['ARM architecture', 'RTOS', 'Interrupts', 'Communication protocols']),
    s('WC', 'Wireless Communication', 3, ['Cellular concepts', 'Fading', 'Diversity', 'OFDM', '4G & 5G']),
  ],
}

const EEE: Record<number, CatalogSubject[]> = {
  2: [
    s('ECA', 'Electrical Circuit Analysis', 4, ['Network theorems', 'Transients', 'Three-phase circuits', 'Two-port networks', 'Resonance']),
    s('EM1', 'Electrical Machines I', 4, ['DC generators', 'DC motors', 'Single-phase transformers', 'Three-phase transformers']),
    s('EDC', 'Electronic Devices & Circuits', 3, ['Diodes', 'Rectifiers', 'BJT', 'FET', 'Amplifiers']),
    s('EMF', 'Electromagnetic Fields', 3, ['Electrostatics', 'Magnetostatics', 'Maxwell’s equations', 'Wave propagation']),
    s('DE', 'Digital Electronics', 3, ['Boolean algebra', 'Combinational circuits', 'Sequential circuits', 'ADC & DAC']),
  ],
  3: [
    s('EM2', 'Electrical Machines II', 4, ['Induction motors', 'Synchronous generators', 'Synchronous motors', 'Special machines']),
    s('PS1', 'Power Systems', 4, ['Generation', 'Transmission line parameters', 'Insulators & cables', 'Distribution']),
    s('CS', 'Control Systems', 3, ['Transfer functions', 'Time response', 'Root locus', 'Frequency response', 'State space']),
    s('PE', 'Power Electronics', 3, ['Power devices', 'Rectifiers', 'Choppers', 'Inverters', 'AC voltage controllers']),
    s('EMI', 'Electrical Measurements', 3, ['Measuring instruments', 'Bridges', 'Energy meters', 'Transducers']),
  ],
  4: [
    s('PSA', 'Power System Analysis', 3, ['Per-unit system', 'Load flow', 'Fault analysis', 'Stability']),
    s('PSP', 'Power System Protection', 3, ['Relays', 'Circuit breakers', 'Protection schemes']),
    s('ED', 'Electric Drives', 3, ['Drive dynamics', 'DC drives', 'Induction motor drives']),
  ],
}

const MECH: Record<number, CatalogSubject[]> = {
  2: [
    s('EMECH', 'Engineering Mechanics', 3, ['Force systems', 'Equilibrium', 'Friction', 'Centroid & MOI', 'Kinematics', 'Work & energy']),
    s('TD', 'Thermodynamics', 4, ['Laws of thermodynamics', 'Entropy', 'Properties of steam', 'Power cycles', 'Refrigeration cycles']),
    s('FM', 'Fluid Mechanics', 4, ['Fluid properties', 'Fluid statics', 'Bernoulli’s equation', 'Flow through pipes', 'Boundary layer']),
    s('SOM', 'Strength of Materials', 4, ['Stress & strain', 'SFD & BMD', 'Bending stresses', 'Torsion', 'Deflection of beams', 'Columns']),
    s('MP', 'Manufacturing Processes', 3, ['Casting', 'Welding', 'Forming', 'Machining basics']),
  ],
  3: [
    s('KOM', 'Kinematics of Machinery', 3, ['Mechanisms', 'Velocity analysis', 'Cams', 'Gears', 'Gear trains']),
    s('DOM', 'Dynamics of Machinery', 3, ['Balancing', 'Governors', 'Gyroscope', 'Vibrations']),
    s('HT', 'Heat Transfer', 4, ['Conduction', 'Convection', 'Radiation', 'Heat exchangers']),
    s('MD', 'Machine Design', 4, ['Design basics', 'Shafts', 'Keys & couplings', 'Springs', 'Bearings', 'Gears']),
    s('ICE', 'IC Engines', 3, ['Engine cycles', 'Combustion', 'Fuel systems', 'Performance testing']),
  ],
  4: [
    s('CAD', 'CAD/CAM', 3, ['Geometric modelling', 'CNC programming', 'FMS', 'CIM']),
    s('RAC', 'Refrigeration & Air Conditioning', 3, ['Vapour compression', 'Refrigerants', 'Psychrometry', 'AC systems']),
    s('OR', 'Operations Research', 3, ['Linear programming', 'Transportation problem', 'Assignment problem', 'Queuing theory']),
  ],
}

const CIVIL: Record<number, CatalogSubject[]> = {
  2: [
    s('SUR', 'Surveying', 4, ['Chain surveying', 'Compass surveying', 'Levelling', 'Theodolite', 'Contouring', 'Total station']),
    s('SOM', 'Strength of Materials', 4, ['Stress & strain', 'SFD & BMD', 'Bending stresses', 'Torsion', 'Deflection']),
    s('FM', 'Fluid Mechanics', 4, ['Fluid statics', 'Kinematics', 'Bernoulli’s equation', 'Pipe flow']),
    s('BMC', 'Building Materials & Construction', 3, ['Bricks & stones', 'Cement', 'Concrete', 'Masonry', 'Foundations']),
  ],
  3: [
    s('SA', 'Structural Analysis', 4, ['Determinacy', 'Slope deflection', 'Moment distribution', 'Influence lines', 'Arches']),
    s('GTE', 'Geotechnical Engineering', 4, ['Soil classification', 'Permeability', 'Consolidation', 'Shear strength', 'Earth pressure']),
    s('RCC', 'Design of RC Structures', 4, ['Limit state method', 'Beams', 'Slabs', 'Columns', 'Footings']),
    s('TE', 'Transportation Engineering', 3, ['Highway planning', 'Geometric design', 'Pavement design', 'Traffic engineering']),
    s('EE', 'Environmental Engineering', 3, ['Water demand', 'Water treatment', 'Sewage treatment', 'Air pollution']),
  ],
  4: [
    s('SSD', 'Design of Steel Structures', 3, ['Connections', 'Tension members', 'Compression members', 'Beams']),
    s('EST', 'Estimation & Costing', 3, ['Methods of estimation', 'Rate analysis', 'Specifications', 'Valuation']),
    s('HWR', 'Hydrology & Water Resources', 3, ['Hydrologic cycle', 'Runoff', 'Hydrographs', 'Irrigation']),
  ],
}

const BY_BRANCH: Record<BranchId, Record<number, CatalogSubject[]>> = {
  cse: CSE,
  it: CSE,
  ece: ECE,
  eee: EEE,
  mech: MECH,
  civil: CIVIL,
}

/** Suggested subjects for a branch and year (year 1 is common to all branches). */
export function suggestSubjects(branch: BranchId | '', year: number): CatalogSubject[] {
  if (year === 1 || !branch) return FIRST_YEAR
  return BY_BRANCH[branch][year] ?? []
}

const ALL: CatalogSubject[] = [FIRST_YEAR, ...Object.values(BY_BRANCH).flatMap((b) => Object.values(b))].flat()

/** Finds a catalogue entry for an existing subject by code or name. */
export function findInCatalog(code: string, name: string): CatalogSubject | undefined {
  const n = name.trim().toLowerCase()
  const c = code.trim().toLowerCase()
  return ALL.find((x) => x.name.toLowerCase() === n) ?? ALL.find((x) => x.code.toLowerCase() === c && c.length >= 2)
}

/** Every catalogue subject, de-duplicated by name — for the "pick from list" sheet. */
export function allCatalogSubjects(): CatalogSubject[] {
  const seen = new Set<string>()
  return ALL.filter((x) => (seen.has(x.name) ? false : (seen.add(x.name), true)))
}
