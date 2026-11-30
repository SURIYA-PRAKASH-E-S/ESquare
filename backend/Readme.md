## Installation Process
change dir:
```sh
cd .\backend\
```

1. create virtual environment

 ```bash
 
   virtualenv myenv
   .\myenv\Scripts\activate
 ```

2. Install dependencies

```bash
pip install django

```

3. make a Dir as ecommerce

```sh
mkdir ecommerce 
```

4. change dir to ecommerce and backend setup

```bash
cd .\ecommerce\
django-admin startproject project
cd .\project\
python manage.py startapp app
```
5. Database creation

```sh
python manage.py migrate
```

Run the server

```sh
python manage.py runserver
```
### Error appears in strict cors origin

```sh
if error : Network Error
AxiosError: Network Error
    at XMLHttpRequest.handleError (http://localhost:3000/static/js/bundle.js:47593:19)
```

```bash
pip install django-cors-headers
```

### setup  django rest framework

```sh
pip install djangorestframework
pip install markdown       # Markdown support for the browsable API.
pip install django-filter  # Filtering support
```

### Create User
```sh
python manage.py createsuperuser
```

### Install pillow
```sh
pip install pillow
```
### while creating models to run this command to create tables

1. create models
```sh
python manage.py makemigration
```

2. create tables

```sh
python manage.py migrate
```

#### Add this for image visible in frontend

```sh
STATIC_URL = 'static/'

MEDIA_URL = '/images/'

STATICFILES_DIRS = [
    BASE_DIR / "static",
]

MEDIA_ROOT = BASE_DIR / "static/images"
```