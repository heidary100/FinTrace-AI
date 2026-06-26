declare module "sec-api" {
  interface QueryBody {
    query: string;
    from: string;
    size: string;
    sort?: Array<Record<string, { order: "asc" | "desc" }>>;
  }

  interface SecApiQueryApi {
    setApiKey(key: string): void;
    getFilings(query: QueryBody): Promise<unknown>;
  }

  interface SecApiExtractorApi {
    setApiKey(key: string): void;
    getSection(
      filingUrl: string,
      section: string,
      returnType: string,
    ): Promise<string>;
  }

  interface SecApiXbrlApi {
    setApiKey(key: string): void;
    xbrlToJson(params: {
      htmUrl?: string;
      xbrlUrl?: string;
      accessionNo?: string;
    }): Promise<unknown>;
  }

  interface SecApiMappingApi {
    setApiKey(key: string): void;
    resolve(parameter: string, value: string): Promise<unknown>;
  }

  interface SecApiFloatApi {
    setApiKey(key: string): void;
    getFloat(params: { ticker?: string; cik?: string }): Promise<unknown>;
  }

  const secApi: {
    setApiKey(key: string): void;
    queryApi: SecApiQueryApi;
    extractorApi: SecApiExtractorApi;
    xbrlApi: SecApiXbrlApi;
    mappingApi: SecApiMappingApi;
    floatApi: SecApiFloatApi;
  };

  export = secApi;
}
