/// <reference types="cypress" />
describe("Verify the Insight Date Compliance Date Service APIs", () => {
  let Data: any;
  let URL: any;
  let apiToken: any;
  let UrlGET: any;
  let sampleBody: any;
  
  before(function () {
    cy.fixture("PetstoreData/petstoreHeaders").then((testdata) => {
      Data = testdata;
      URL = Data.PetstoreAITest.PetstoreBaseURL;
      apiToken = Data.PetstoreAITest.PetstoreAPIKey;
      UrlGET = Data.PetstoreAITest.GetURL;
    });
    cy.fixture("PetstoreData/petstoreDataAll.json").then((jsonData) => {
      sampleBody = jsonData; // Assign the loaded JSON to sampleBody
    });
  });

  const makePostRequest = (URL, apiToken, sampleBody = {}) => {
    return cy.request({
      method: "POST",
      url: URL,
      failOnStatusCode: false,
      headers: {
        Accept: "*/*",
        "Content-Type": "application/json",
        Token: apiToken,
      },
      body: sampleBody,
    });
  };

  // Define types for the response and result objects
  interface Result {
    id?: string | null;
    name?: string | null;
    photoUrls?: string | null;
    tags?: string | null;
  }
  interface ResponseObj {
    requestID: string;
    status: string;
    result: Result | null;
    requestData: any;
  }

  it("TC-01: Validate the request id POST API & Save Output", () => {
    const testDataFile =
      "cypress/fixtures/PetstoreData/petstoreDataAll.json";
    const outputFile =
      "cypress/fixtures/PetstoreData/petstoreDataAll_Output.json";
    const MAX_RETRIES = 0;
    const RETRY_DELAY = 2000;
    cy.writeFile(outputFile, JSON.stringify({ results: [] }));
    cy.readFile(testDataFile).then((testData) => {
      testData.forEach((data) => {
        makePostRequest(URL, apiToken, data)
          .then((resFromPost) => {
            expect(resFromPost.status).to.eq(202);
            const requestID = resFromPost.body.requestId;
            cy.log(requestID);
            console.log(requestID);
            checkStatusAndSaveOutput(requestID, 0, data);
          })
          .then(null, (error) => {
            logErrorInResults("POST request failed", error);
          });
      });
    });
    const checkStatusAndSaveOutput = (
      requestID: string,
      retryCount: number,
      requestData: any
    ) => {
      const fullGetUrl = `${UrlGET}${requestID}`;
      cy.request({
        method: "GET",
        url: fullGetUrl,
        headers: {
          Accept: "*/*",
          "Content-Type": "application/json",
          Token: apiToken,
        },
        failOnStatusCode: false,
      })
        .then((resFromGet) => {
          const status = resFromGet.body.status;
          const result = resFromGet.body.result;
          const responseObj: ResponseObj = {
            requestID: requestID,
            status: status,
            result: result || null,
            requestData: requestData,
          };
          if (status === "COMPLETED" && result) {
            responseObj.result.id = result?.id || null;
            responseObj.result.name = result?.name || null;
            responseObj.result.photoUrls = result?.photoUrls || null;
            responseObj.result.tags = result?.tags || null;
          }
          if (
            status === "COMPLETED" ||
            status === "IN_PROGRESS" ||
            status === "ACCEPTED" ||
            status === "ERROR"
          ) {
            cy.readFile(outputFile).then((jsonData) => {
              if (!jsonData.results) {
                jsonData.results = [];
              }
              jsonData.results.push(responseObj);
              cy.writeFile(outputFile, JSON.stringify(jsonData, null, 2));
            });
          }
          if (status !== "COMPLETED" && retryCount < MAX_RETRIES) {
            cy.log(`Task ${status} for request ${requestID}. Retrying...`);
            cy.wait(RETRY_DELAY);
            checkStatusAndSaveOutput(requestID, retryCount + 1, requestData);
          } else if (retryCount >= MAX_RETRIES) {
            logErrorInResults(
              `Task ${status} for request ${requestID} exceeded retry limit.`,
              { status, requestID }
            );
          }
        })
        .then(null, (error) => {
          logErrorInResults("GET request failed", error);
        });
    };
    const logErrorInResults = (message: string, error: any) => {
      console.error(`Error: ${message}`, error);
    };
  });

  it("TC-02: Validate the POST API with empty body", () => {
    makePostRequest(URL, apiToken, null).then((resFromPost) => {
      expect(resFromPost.status).to.eq(422);
    });
  });

  it("TC-03: Validate the POST API with null body", () => {
    makePostRequest(URL, apiToken, {}).then((resFromPost) => {
      expect(resFromPost.status).to.eq(422);
    });
  });

  it("TC-04: Validate the response of POST API empty code parameter", () => {
    makePostRequest(URL, " ", sampleBody).then((resFromPost) => {
      expect(resFromPost.status).to.eq(403);
      expect(resFromPost.body.detail).to.contains("Not authenticated");
    });
  });

  it("TC-05: Validate the POST API with invalid JSON structure", () => {
    const invalidBody = "{ invalidJson: true";
    makePostRequest(URL, apiToken, invalidBody).then((resFromPost) => {
      expect(resFromPost.status).to.eq(422);
    });
  });

  it("TC-06: Validate the POST API with 'status' as Null", () => {
    const modifiedBody = { ...sampleBody, status: null };
    makePostRequest(URL, apiToken, modifiedBody).then((resFromPost) => {
      expect(resFromPost.status).to.eq(422);
    });
  });

  it("TC-07: Validate the POST API with incorrect authorization", () => {
    makePostRequest(
      URL,
      Data.PetstoreAITest.InvalidAPIKey,
      sampleBody
    ).then((resFromPost) => {
      expect(resFromPost.status).to.eq(403);
    });
  });

  it("TC-08: Validate the POST API with incorrect URL", () => {
    makePostRequest(
      Data.PetstoreAITest.InvalidPetstoreURL,
      apiToken,
      sampleBody
    ).then((resFromPost) => {
      expect(resFromPost.status).to.eq(404);
      expect(resFromPost.body.detail).to.contains("Not Found");
    });
  });
});
