import * as XLSX from 'xlsx'; // library used to read and parse Excel files
import path from 'path'; // Node.js built-in module for building file paths that work on any OS

// Generic function: T is the type of one row (e.g. AddressData), so the result is a typed array T[]
export function readExcel<T>(fileName: string, sheetName: string): T[] {
    const filepath = path.join(__dirname, '..','data', fileName); // full path: this folder (utils) -> up one level -> data -> fileName
    const workbook = XLSX.readFile(filepath); // open the Excel file and load the whole workbook into memory
    const worksheet = workbook.Sheets[sheetName]; // get the sheet by its name (must match the Excel tab name exactly, including upper/lower case)

    // stop with a clear message if the sheet does not exist, instead of silently returning no rows
    if (!worksheet) {
        throw new Error(`Sheet "${sheetName}" not found in ${fileName}. Available sheets: ${workbook.SheetNames.join(', ')}`);
    }

   //convert sheet rows to array of objects
    const data  = XLSX.utils.sheet_to_json<T>(worksheet, {
        raw: false, // returns every cell as text (400001 -> "400001"). If not declared, expect this error: "locator.fill: value: expected string, got number"
        defval: '', // returns an empty cell as ''. If not declared, the key is missing (undefined), expect this error: "locator.fill: value: expected string, got undefined"
    }); // first row (headers) becomes the keys, each later row becomes one object
    console.log(`Read ${data.length} rows from sheet "${sheetName}" in ${fileName}`); // log how many data rows were read, useful for debugging
    return data; // return the rows to the caller (e.g. a test that loops over them)

}
