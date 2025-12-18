import { Services } from "../services";

export abstract class BaseController {
  services: Services;

  protected constructor(services: Services) {
    this.services = services;
  }
}
