/***
 * data types  -match Excel  and CSV file data types
 * @author : Suresh Nemani
 * @date : 2024-06-05
 * @version : 1.0.0
 * @description : This file contains the data types for the project. 
 * each of the data types are used to define the structure of the data sheet ,
 * that is used in the project.
 */
export type AddressData = {
    firstName: string;
    lastName: string;
    street: string;
    city: string;
    country: string;
    state: string;
    pinCode: string;
}

export type SearchData = {
    Keyword: string;
    MaxPrice: string;
}
