const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');

let db;

(async () => {
    db = await open({
        filename: './supermercado.db',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS productos (
            id INTEGER PRIMARY KEY,
            nombre TEXT,
            tipo TEXT,
            precio REAL,
            stock INTEGER
        )
    `);

    const count = await db.get('SELECT COUNT(*) as total FROM productos');
    if (count.total === 0) {
        const productos = [
            [115, 'Rib Eye 1kg', 'Lácteos y refrigerados', 569.80, 20],
            [278, 'Desodorante Rexona', 'Cuidado personal y belleza', 63.00, 13],
            [48, 'Atún Dolores en Agua', 'Enlatados', 24.00, 53],
            [74, 'Queso Oaxaca La Villita', 'Lácteos y refrigerados', 77.00, 10],
            [82, 'Jabón líquido Persil 6.64L', 'Limpieza y hogar', 223.00, 34]
        ];
        // Generar 55 productos adicionales automáticamente
        const tipos = ['Lácteos y refrigerados', 'Productos frescos', 'Bebidas', 'Limpieza y hogar', 'Cuidado personal y belleza', 'Mascotas', 'Bebés', 'Enlatados'];
        for(let i = 1; i <= 55; i++) {
            productos.push([1000 + i, `Producto Especial ${i}`, tipos[Math.floor(Math.random() * tipos.length)], (Math.random() * 200 + 10).toFixed(2), Math.floor(Math.random() * 100)]);
        }
        for (let p of productos) {
            await db.run('INSERT INTO productos VALUES (?,?,?,?,?)', p);
        }
    }
})();

app.get('/', async (req, res) => {
    const { busca, filtro } = req.query;
    let sql = 'SELECT * FROM productos';
    let params = [];
    if (busca && filtro && filtro !== 'todos') {
        sql += ` WHERE ${filtro} LIKE ?`;
        params.push(`%${busca}%`);
    }
    const productos = await db.all(sql, params);
    res.render('index', { productos });
});

app.get('/nuevo', (req, res) => res.render('form', { producto: null }));

app.get('/editar/:id', async (req, res) => {
    const producto = await db.get('SELECT * FROM productos WHERE id = ?', [req.params.id]);
    res.render('form', { producto });
});

app.post('/guardar', async (req, res) => {
    const { id, nombre, tipo, precio, stock } = req.body;
    await db.run('INSERT OR REPLACE INTO productos VALUES (?,?,?,?,?)', [id, nombre, tipo, precio, stock]);
    res.redirect('/');
});

app.get('/eliminar/:id', async (req, res) => {
    await db.run('DELETE FROM productos WHERE id = ?', [req.params.id]);
    res.redirect('/');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor listo en puerto ${PORT}`));