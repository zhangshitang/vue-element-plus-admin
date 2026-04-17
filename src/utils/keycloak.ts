import Keycloak from 'keycloak-js'

// Keycloak 配置
const keycloakConfig = {
  url: 'http://localhost:8080', // Keycloak 服务器地址
  realm: 'phonetest', // 领域名称
  clientId: 'vueclient' // 客户端 ID
}

// 初始化 Keycloak 实例
const keycloak = new Keycloak(keycloakConfig)

export default keycloak
