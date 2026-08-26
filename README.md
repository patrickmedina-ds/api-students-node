# API REST de estudiantes con Node.js y SQLite3

Ejemplo CRUD listo para ejecutarse localmente y, en una segunda etapa, dentro de una máquina virtual EC2.

## Requisitos

- Node.js 22 o superior
- npm
- Postman (aplicación de escritorio o web con Desktop Agent)

## Ejecutar localmente

```bash
cd "Semana 2/Taller 1 Semana 02/api-students-node"
npm install
npm start
```

La API escucha en todas las interfaces (`0.0.0.0`) y usa el puerto `3000`. Desde la misma computadora se accede mediante:

```text
http://localhost:3000
```

La primera ejecución crea automáticamente `data/students.db` con la tabla `students`.

Para desarrollo con reinicio automático:

```bash
npm run dev
```

Para cambiar el puerto o la ubicación de la base:

```bash
PORT=8000 DATABASE_PATH=./data/otro-nombre.db npm start
```

## Endpoints

| Método | Ruta | Resultado |
| --- | --- | --- |
| `GET` | `/health` | Comprueba API y base de datos |
| `GET` | `/api/students` | Lista estudiantes |
| `GET` | `/api/students/:id` | Obtiene un estudiante |
| `POST` | `/api/students` | Crea un estudiante |
| `PUT` | `/api/students/:id` | Reemplaza los datos de un estudiante |
| `DELETE` | `/api/students/:id` | Elimina un estudiante |

Ejemplo de cuerpo JSON para `POST` y `PUT`:

```json
{
  "firstname": "Juan",
  "lastname": "Pérez",
  "gender": "masculino",
  "age": 23
}
```

## Probar con Postman

1. Abra Postman y seleccione **Import**.
2. Importe `api-students-node.postman_collection.json`.
3. Confirme que la variable de colección `baseUrl` sea `http://localhost:3000`.
4. Con la API ejecutándose, abra la colección y seleccione **Run collection**.
5. Ejecute las siete solicitudes en el orden definido. La solicitud de creación guarda automáticamente el `studentId` usado por las siguientes.

Cada solicitud tiene pruebas de estado y contenido. El resultado esperado es que todas queden en verde.

La misma colección también puede ejecutarse desde la terminal con el runner oficial de colecciones de Postman:

```bash
npx --yes newman run api-students-node.postman_collection.json --bail
```

## Verificación automática sin Postman

```bash
npm test
```

## Puerto local y futura EC2

En local no existe un *Security Group* de AWS que modificar. La API ya escucha en `0.0.0.0:3000`, por lo que Postman puede acceder por `localhost:3000`.

Cuando se copie a EC2 se deberá crear una regla de entrada en el Security Group:

- Tipo: `Custom TCP`
- Puerto: `3000`
- Origen durante la prueba: `Mi IP` (su IP pública con máscara `/32`)

No conviene exponer SSH ni la API a `0.0.0.0/0` salvo que el ejercicio lo requiera expresamente. Si la instancia utiliza UFW, además se permitirá el puerto con `sudo ufw allow 3000/tcp`. En producción es preferible publicar por `80/443` mediante un proxy inverso y mantener el puerto `3000` privado.
