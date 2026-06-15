import 'dotenv/config'
import mysql from 'mysql2/promise';


// Padrão de projeto utilizado na classe de conexão com banco de dados : SINGLETON
class Database {
    static #instance = null;
    #pool;

    #createPool(){
        this.#pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            port : process.env.DB_PORT,
            database: process.env.DB_DATABASE,
            password : process.env.DB_PASSWORD,
            waitForConnections: true,
            connectionLimit: 100,
            queueLimit: 0,
            ssl: {
                rejectUnauthorized: false
            }
        });
    };

    static getInstance(){
        if(!Database.#instance){
            Database.#instance= new Database();
            Database.#instance.#createPool();
        }
        return Database.#instance;
    }

    getPool(){
        return this.#pool;
    }
};

export const connection = Database.getInstance().getPool();

export async function initializeDatabase() {
    console.log("Inicializando o banco de dados e tabelas...");
    try {
        const tempConnection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            port: process.env.DB_PORT,
            ssl: { rejectUnauthorized: false }
        });

        const dbName = process.env.DB_DATABASE || 'deploy';

        await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \${dbName}\;`);
        await tempConnection.query(`USE \${dbName}\;`);

        // Tabela categorias
        await tempConnection.query(`
            CREATE TABLE IF NOT EXISTS categorias (
              Id INT NOT NULL AUTO_INCREMENT,
              Nome VARCHAR(45) NOT NULL,
              Descricao VARCHAR(100) NULL DEFAULT NULL,
              DataCad TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (Id)
            );
        `);

        // Tabela clientes
        await tempConnection.query(`
            CREATE TABLE IF NOT EXISTS clientes (
              Id INT NOT NULL AUTO_INCREMENT,
              Nome VARCHAR(100) NOT NULL,
              Cpf CHAR(11) NOT NULL,
              DataCad TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (Id),
              UNIQUE INDEX Cpf (Cpf ASC)
            );
        `);

        // Tabela enderecos
        await tempConnection.query(`
            CREATE TABLE IF NOT EXISTS enderecos (
              Id INT NOT NULL AUTO_INCREMENT,
              IdCliente INT NOT NULL,
              Cep CHAR(8) NOT NULL,
              Logradouro VARCHAR(100) NOT NULL,
              Numero VARCHAR(10) NOT NULL,
              Bairro VARCHAR(50) NOT NULL,
              Cidade VARCHAR(50) NOT NULL,
              Estado CHAR(100) NOT NULL,
              Complemento VARCHAR(100) NULL DEFAULT NULL,
              DataCad TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (Id),
              INDEX IdCliente (IdCliente ASC),
              CONSTRAINT enderecos_ibfk_1
                FOREIGN KEY (IdCliente)
                REFERENCES clientes (Id)
                ON DELETE RESTRICT
                ON UPDATE CASCADE
            );
        `);

        // Tabela pedidos
        await tempConnection.query(`
            CREATE TABLE IF NOT EXISTS pedidos (
              Id INT NOT NULL AUTO_INCREMENT,
              ClienteId INT NOT NULL,
              SubTotal DECIMAL(18,2) NOT NULL,
              Status ENUM('Aberto', 'Finalizado', 'Pendente') NOT NULL,
              DataCad TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (Id, ClienteId),
              INDEX FK_clientes_pedidos (ClienteId ASC),
              CONSTRAINT FK_clientes_pedidos
                FOREIGN KEY (ClienteId)
                REFERENCES clientes (Id)
            );
        `);

        // Tabela produtos
        await tempConnection.query(`
            CREATE TABLE IF NOT EXISTS produtos (
              Id INT NOT NULL AUTO_INCREMENT,
              IdCategoria INT NOT NULL,
              Nome VARCHAR(100) NOT NULL,
              Valor DECIMAL(10,2) NOT NULL,
              CaminhoImagem VARCHAR(255) NULL DEFAULT NULL,
              DataCad TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (Id),
              INDEX IdCategoria (IdCategoria ASC),
              CONSTRAINT produtos_ibfk_1
                FOREIGN KEY (IdCategoria)
                REFERENCES categorias (Id)
                ON DELETE RESTRICT
                ON UPDATE CASCADE
            );
        `);

        // Tabela itempedidos
        await tempConnection.query(`
            CREATE TABLE IF NOT EXISTS itempedidos (
              Id INT NOT NULL AUTO_INCREMENT,
              PedidoId INT NOT NULL,
              ProdutoId INT NOT NULL,
              Quantidade DECIMAL(18,2) NOT NULL,
              ValorItem DECIMAL(18,2) NOT NULL,
              PRIMARY KEY (Id, PedidoId, ProdutoId),
              INDEX fk_itens_pedido_pedidos (PedidoId ASC),
              INDEX FK_itensPedidos_produtos (ProdutoId ASC),
              CONSTRAINT fk_itens_pedido_pedidos
                FOREIGN KEY (PedidoId)
                REFERENCES pedidos (Id),
              CONSTRAINT FK_itensPedidos_produtos
                FOREIGN KEY (ProdutoId)
                REFERENCES produtos (Id)
            );
        `);

        // Tabela telefones
        await tempConnection.query(`
            CREATE TABLE IF NOT EXISTS telefones (
              Id INT NOT NULL AUTO_INCREMENT,
              IdCliente INT NOT NULL,
              Numero VARCHAR(15) NOT NULL,
              DataCad TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (Id),
              INDEX IdCliente (IdCliente ASC),
              CONSTRAINT telefones_ibfk_1
                FOREIGN KEY (IdCliente)
                REFERENCES clientes (Id)
                ON DELETE RESTRICT
                ON UPDATE CASCADE
            );
        `);

        await tempConnection.end();
        console.log("Banco de dados e tabelas verificados/criados com sucesso.");
    } catch (error) {
        console.error("Erro ao criar o banco ou as tabelas:", error);
        throw error;
    }
}