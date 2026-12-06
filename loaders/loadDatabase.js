const { createConnection } = require ('mysql')
const { databasePassword, databaseUser, databaseHost, databaseDB } = require('../config')

module.exports = () => {

    return new Promise((resolve, reject) => {

        const db = createConnection({
            host: databaseHost,
            user: databaseUser,
            password: databasePassword,
            database: databaseDB
        });

        db.connect((err) => {
            if (err) {
                console.log("[DATABASE] Error => An error has occured while connecting to the database !");
                return reject(err);
            }

            console.log("[DATABASE] Connection => The database has been connected successfully !");
            resolve(db);
        });
    });
}