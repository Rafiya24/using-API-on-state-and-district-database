const express = require("express");
const { open } = require("sqlite");
const sqlite3 = require("sqlite3");
const path = require("path");

const app = express();
app.use(express.json());

const dbPath = path.join(__dirname, "covid19India.db");
let db = null;

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });
    app.listen(3000, () => {
      console.log("Server Running on http://localhost:3000");
    });
  } catch (e) {
    console.log(e.message);
    process.exit(1);
  }
};

initializeDBAndServer();

//Get states
app.get("/states/", async (request, response) => {
  const getStatesQuery = `SELECT * FROM state`;
  const statesList = await db.all(getStatesQuery);
  const result = (statesList) => {
    return {
      stateId: statesList.state_id,
      stateName: statesList.state_name,
      population: statesList.population,
    };
  };
  response.send(statesList.map((eachState) => result(eachState)));
});

//Get state
app.get("/states/:stateId/", async (request, response) => {
  const { stateId } = request.params;
  const getStateQuery = `SELECT * FROM state WHERE state_id = ${stateId}`;
  const theState = await db.get(getStateQuery);
  const result = {
    stateId: theState.state_id,
    stateName: theState.state_name,
    population: theState.population,
  };
  response.send(result);
});

//Create district
app.post("/districts/", async (request, response) => {
  const districtDetails = request.body;
  const {
    districtName,
    stateId,
    cases,
    cured,
    active,
    deaths,
  } = districtDetails;
  const createDistrictQuery = `INSERT INTO district
    (district_name,state_id,cases,cured,active,deaths)
    VALUES (
        '${districtName}',${stateId},${cases},${cured},${active},${deaths}
    );`;
  const dbResponse = await db.run(createDistrictQuery);
  response.send("District Successfully Added");
});

//Get district
app.get("/districts/:districtId/", async (request, response) => {
  const { districtId } = request.params;
  const getDistrictQuery = `SELECT * FROM district WHERE district_id = ${districtId}`;
  const dbResponse = await db.get(getDistrictQuery);
  const result = {
    districtId: dbResponse.district_id,
    districtName: dbResponse.district_name,
    stateId: dbResponse.state_id,
    cases: dbResponse.cases,
    cured: dbResponse.cured,
    active: dbResponse.active,
    deaths: dbResponse.deaths,
  };
  response.send(result);
});

//Delete district
app.delete("/districts/:districtId/", async (request, response) => {
  const { districtId } = request.params;
  const deleteDistrictQuery = `DELETE FROM district WHERE district_id = ${districtId}`;
  const dbResponse = await db.run(deleteDistrictQuery);
  response.send("District Removed");
});

//Update district
app.put("/districts/:districtId/", async (request, response) => {
  const districtDetails = request.body;
  const {
    districtName,
    stateId,
    cases,
    cured,
    active,
    deaths,
  } = districtDetails;
  const updateDistrictQuery = `UPDATE district SET district_name = '${districtName}',
  state_id = ${stateId},cases = ${cases},cured = ${cured},active = ${active},deaths = ${deaths}`;
  const dbResponse = await db.run(updateDistrictQuery);
  response.send("District Details Updated");
});

//Get statics of state
app.get("/states/:stateId/stats/", async (request, response) => {
  const { stateId } = request.params;
  const statisticsQuery = `SELECT SUM(cases) as totalCases,SUM(cured) as totalCured,
  SUM(active) as totalActive,SUM(deaths) as totalDeaths FROM district
 WHERE state_id = ${stateId}`;
  const dbResponse = await db.get(statisticsQuery);
  response.send(dbResponse);
});

//Get district of state
app.get("/districts/:districtId/details/", async (request, response) => {
  const { districtId } = request.params;
  const getStateIdQuery = `SELECT state_id FROM district WHERE district_id = ${districtId}`;
  const getStateIdQueryResponse = await db.get(getStateIdQuery);
  const getStateNameQuery = `SELECT state_name as stateName
   FROM state WHERE state_id = ${getStateIdQueryResponse.state_id}`;
  const dbResponse = await db.get(getStateNameQuery);
  response.send(dbResponse);
});

module.exports = app;
