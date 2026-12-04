/**
 * Common medicine and supplement names for search suggestions. Kept in the app,
 * so nothing the patient types is sent anywhere.
 */
export const CATALOG: readonly string[] = [
  'Acetaminophen', 'Albuterol', 'Alendronate', 'Allopurinol', 'Alprazolam', 'Amitriptyline',
  'Amlodipine', 'Amoxicillin', 'Apixaban', 'Aripiprazole', 'Aspirin', 'Atenolol', 'Atorvastatin',
  'Azithromycin', 'Baclofen', 'Benazepril', 'Bisoprolol', 'Bupropion', 'Buspirone', 'Calcium',
  'Carbidopa-Levodopa', 'Carvedilol', 'Celecoxib', 'Cephalexin', 'Cetirizine', 'Chlorthalidone',
  'Ciprofloxacin', 'Citalopram', 'Clonazepam', 'Clonidine', 'Clopidogrel', 'Cyclobenzaprine',
  'Dapagliflozin', 'Diclofenac', 'Digoxin', 'Diltiazem', 'Docusate', 'Donepezil', 'Doxycycline',
  'Duloxetine', 'Dutasteride', 'Empagliflozin', 'Enalapril', 'Escitalopram', 'Esomeprazole',
  'Estradiol', 'Ezetimibe', 'Famotidine', 'Fenofibrate', 'Ferrous sulfate', 'Finasteride',
  'Fish oil', 'Fluoxetine', 'Fluticasone', 'Folic acid', 'Furosemide', 'Gabapentin', 'Galantamine',
  'Glimepiride', 'Glipizide', 'Hydralazine', 'Hydrochlorothiazide', 'Hydrocodone-Acetaminophen',
  'Hydroxychloroquine', 'Hydroxyzine', 'Ibuprofen', 'Insulin glargine', 'Isosorbide mononitrate',
  'Lamotrigine', 'Lansoprazole', 'Latanoprost', 'Levetiracetam', 'Levothyroxine', 'Linagliptin',
  'Liraglutide', 'Lisinopril', 'Loratadine', 'Lorazepam', 'Losartan', 'Magnesium', 'Meloxicam',
  'Memantine', 'Metformin', 'Methocarbamol', 'Methotrexate', 'Metoprolol', 'Mirtazapine',
  'Montelukast', 'Multivitamin', 'Naproxen', 'Nifedipine', 'Nitrofurantoin', 'Nitroglycerin',
  'Olanzapine', 'Olmesartan', 'Omeprazole', 'Ondansetron', 'Oxybutynin', 'Oxycodone',
  'Pantoprazole', 'Paroxetine', 'Potassium chloride', 'Pravastatin', 'Prednisone', 'Pregabalin',
  'Propranolol', 'Quetiapine', 'Ramipril', 'Rivaroxaban', 'Rivastigmine', 'Ropinirole',
  'Rosuvastatin', 'Semaglutide', 'Senna', 'Sertraline', 'Simvastatin', 'Sitagliptin',
  'Spironolactone', 'Tamsulosin', 'Telmisartan', 'Timolol', 'Tiotropium', 'Tizanidine',
  'Topiramate', 'Torsemide', 'Tramadol', 'Trazodone', 'Triamterene-HCTZ', 'Valsartan',
  'Venlafaxine', 'Verapamil', 'Vitamin B12', 'Vitamin C', 'Vitamin D3', 'Warfarin', 'Zolpidem',
  'Zinc',
];

/** Names starting with the query come first, then names that merely contain it. */
export function searchMedicines(query: string, limit = 6): string[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [];
  const starts = CATALOG.filter((name) => name.toLowerCase().startsWith(wanted));
  const contains = CATALOG.filter((name) => name.toLowerCase().indexOf(wanted) > 0);
  return [...starts, ...contains].slice(0, limit);
}
