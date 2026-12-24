import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import * as ExceptionHelpers from './exception-helpers';
import { Request } from 'express';
import { internalServerError } from '../exception-response/internal-server-error';

describe('Exception helper functions', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('extractRequestAndResponse', () => {
    it('should properly extract and return request and response objects', () => {
      const mockRequest = 'mockRequest';
      const mockResponse = 'mockResponse';
      const mockGetResponse = jest.fn(() => mockResponse);
      const mockGetRequest = jest.fn(() => mockRequest);
      const mockSwitchToHttp = jest.fn(() => ({
        getResponse: mockGetResponse,
        getRequest: mockGetRequest,
      }));

      const mockHostArgument = {
        switchToHttp: mockSwitchToHttp,
      } as unknown as ArgumentsHost;

      const result =
        ExceptionHelpers.extractRequestAndResponse(mockHostArgument);

      expect(mockSwitchToHttp).toHaveBeenCalledTimes(1);

      expect(mockGetResponse).toHaveBeenCalledTimes(1);
      expect(mockGetRequest).toHaveBeenCalledTimes(1);

      expect(result.res).toBe(mockResponse);
      expect(result.req).toBe(mockRequest);
    });
  });

  describe('generateStandardLoggingParams', () => {
    it('should properly generate standard logging parameters', () => {
      const mockRequestObject = {
        params: 'mockParams',
        query: 'mockQuery',
        body: {
          plain: 'value',
        },
        path: 'mockPath',
        url: 'mockUrl',
        baseUrl: 'mockBaseUrl',
        method: 'mockMethod',
      } as unknown as Request;

      const result =
        ExceptionHelpers.generateStandardLoggingParams(mockRequestObject);

      expect(result).toEqual({
        requestParams: mockRequestObject.params,
        requestQuery: mockRequestObject.query,
        requestBody: mockRequestObject.body,
        requestPath: mockRequestObject.path,
        requestUrl: mockRequestObject.url,
        requestBaseUrl: mockRequestObject.baseUrl,
        requestMethod: mockRequestObject.method,
      });
    });

    it('should properly mask nested password properties of request body', () => {
      const mockRequestObject = {
        body: {
          password: 'mockPassword',
          profile: {
            password: 'nestedPassword',
          },
        },
      } as unknown as Request;

      const result =
        ExceptionHelpers.generateStandardLoggingParams(mockRequestObject);

      expect(result.requestBody.password).toBeDefined();
      expect(result.requestBody.password).toEqual('*****');
      expect(
        (result.requestBody.profile as { password: string }).password
      ).toBe('*****');
    });
  });

  describe('normalizeHttpException', () => {
    it('should normalize validation exception responses', () => {
      const exception = new BadRequestException({
        statusCode: 400,
        message: 'Uneti podaci nisu ispravni.',
        errors: ['email must be an email'],
      });

      expect(ExceptionHelpers.normalizeHttpException(exception)).toEqual({
        statusCode: 400,
        message: 'Uneti podaci nisu ispravni.',
        errors: ['email must be an email'],
      });
    });

    it('should normalize string exception responses', () => {
      const exception = new BadRequestException('Custom bad request');

      expect(ExceptionHelpers.normalizeHttpException(exception)).toEqual({
        statusCode: 400,
        message: 'Uneti podaci nisu ispravni.',
        errors: ['Custom bad request'],
      });
    });
  });

  describe('getInternalServerErrorResponse', () => {
    it('should return the standard internal server error response', () => {
      expect(ExceptionHelpers.getInternalServerErrorResponse()).toEqual(
        internalServerError
      );
    });
  });
});
