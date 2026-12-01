import fastify from "fastify";

import "../types/fastify.type";

import AuthController from "../controllers/auth.controller";
import { DEFAULT_PLUGINS, plugins, ServerPlugins } from "../plugins";

class Server {
  public static readonly app = fastify({
    logger: false,
    trustProxy: true,
  });

  // Az indításkor betöltött, a figyelmeztetéssel betöltött és a hibát dobó pluginok.
  // A figyelmeztetéssel betöltöttek a loadedPlugins-ban is benne vannak.
  static readonly loadedPlugins: string[] = [];
  static readonly warnedPlugins: { plugin: string; warnings: string[] }[] = [];
  static readonly failedPlugins: string[] = [];

  //*------------------------------------------------------------------------------------------------------------------
  //* Init Plugins
  //*------------------------------------------------------------------------------------------------------------------
  static async initPlugins(pluginList: readonly ServerPlugins[] = DEFAULT_PLUGINS) {
    for (const plugin of pluginList) {
      try {
        const warnings = (await plugins[plugin](this.app))?.warnings ?? [];
        this.loadedPlugins.push(plugin);

        if (warnings.length) {
          this.warnedPlugins.push({ plugin, warnings });
          for (const warning of warnings) console.warn(`[${plugin}] ${warning}`);
        }
      } catch (error) {
        this.failedPlugins.push(plugin);
        console.error(`Failed to initialize plugin "${plugin}":`, error);
      }
    }

    const warned = this.warnedPlugins.length ? ` (${this.warnedPlugins.length} with warnings)` : "";
    console.log(
      `${this.loadedPlugins.length}/${pluginList.length} plugin successfully inited${warned}.`,
    );
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Init Routes
  //*------------------------------------------------------------------------------------------------------------------
  // A REST végpontok közül csak a bejelentkezés maradt, minden más a GraphQL-en (/graphql) érhető el
  static async initRoutes() {
    try {
      AuthController.init(this.app, { prefix: "/auth" });

      console.log("Routes successfully inited.");
    } catch (error) {
      console.error("Failed to initialize routes.", error);
    }
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Start
  //*------------------------------------------------------------------------------------------------------------------
  static async start() {
    try {
      const address = await this.app.listen({ port: this.app.config.PORT, host: "0.0.0.0" });

      console.success(`Server listening at ${address}`);
      console.log(`Server running in ${this.app.config.NODE_ENV}`);
      if (this.app.config.NODE_ENV === "development")
        console.log(`GraphiQL available at ${address}/graphiql`);
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Stop
  //*------------------------------------------------------------------------------------------------------------------
  // Leállás (SIGINT / SIGTERM). A második jelzés nem indít újabb leállást.
  private static stopping = false;

  static async stop(signal: string) {
    if (this.stopping) return;
    this.stopping = true;

    console.log(`Server stopping (${signal})...`);
    await this.app.close();
  }
}

export default Server;
