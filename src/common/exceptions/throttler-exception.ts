import { HttpException, HttpStatus } from '@nestjs/common';

export class CustomThrottlerException extends HttpException {
  constructor() {
    super(
      {
        success: false,
        message: 'Too many requests, please try again later.',
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}