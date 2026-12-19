# CoCook

**CoCook** es una aplicación web para planificar comidas en grupo. Permite organizar un calendario semanal compartido, gestionar la despensa y la lista de la compra, calcular macronutrientes y usar tanto recetas propias como productos de [Open Food Facts](https://es.openfoodfacts.org/).

![Inicio Co-Cook](img/inicio.png)

## Funcionalidades principales

* **Autenticación:** registro e inicio de sesión con email/contraseña (JWT) o Google Sign-In.
* **Grupos:** invitación mediante código y gestión de miembros.
* **Comidas y catálogo:** creación de comidas simples o con ingredientes, colección personal (*Mis comidas*) y búsqueda en el catálogo importado de Open Food Facts.
* **Planificador semanal:** calendario de 7 días × 4 franjas (desayuno, comida, merienda y cena), resumen diario de macros y marcado de *"He cocinado esto"* con descuento automático de la despensa.
* **Despensa y lista de la compra:** gestión compartida, registro de compras y sugerencias basadas en el planificador.

## Stack tecnológico

* **Backend:** Java 21, Spring Boot 4 (Gradle), MariaDB, JPA, Lombok, JWT + Google Sign-In.
* **Frontend:** React + Vite (JavaScript), TanStack Query, Axios.

## Requisitos

* Java 21
* MariaDB
* Node.js y npm

## Puesta en marcha

1. **Clonar el repositorio:**

   ```bash
   git clone https://github.com/Casiopobre/Co-Cook.git
   cd Co-Cook
   ```

2. **Configurar variables de entorno:**

   * **Backend:** crea `application-local.properties` con los datos de MariaDB, `jwt.secret`, `jwt.expiration-ms`, `cors.allowed-origin` (`http://localhost:5173`), `google.client-id` y `app.upload-dir`.
   * **Frontend:** revisa `.env.development` (`VITE_API_URL=http://localhost:8080`) y añade `VITE_GOOGLE_CLIENT_ID` en `.env.local` para usar Google Sign-In.

3. **Arrancar el backend:**

   ```bash
   cd backend
   ./gradlew bootRun --args='--spring.profiles.active=local'
   ```

4. **Arrancar el frontend:**

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

La app estará disponible en `http://localhost:5173` y la API en `http://localhost:8080`.

## Licencia
Este proyecto está bajo la licencia [MIT](LICENSE).
