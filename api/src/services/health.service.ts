import Server from "../modules/server.module";

class HealthService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Uptime
  //*------------------------------------------------------------------------------------------------------------------
  static uptime() {
    const uptimeSeconds = process.uptime();

    const hours = Math.floor(uptimeSeconds / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);
    const seconds = Math.floor(uptimeSeconds % 60);

    return {
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: uptimeSeconds,
        formatted: `${hours}h ${minutes}m ${seconds}s`,
      },
      environment: Server.app.config.NODE_ENV,
    };
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* About
  //*------------------------------------------------------------------------------------------------------------------
  static about() {
    return {
      name: "TestForge",
      description: "Tanulást segítő alkalmazás API!",
      creator: {
        name: "Gilián Erik",
        github: "https://github.com/Gircsi117",
      },
    };
  }
}

export default HealthService;
