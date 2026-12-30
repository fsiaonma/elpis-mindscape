const fs = require('node:fs')
if (fs.existsSync('.env')) process.loadEnvFile('.env')
process.env._ENV = 'production'
process.env.PORT = process.env.PORT || '8043'
process.env.IP = '127.0.0.1'
require('@fsiaonma/elpis').serverStart({ name: '心屿', homePage: '/view/mind', aiRuntime: true })
