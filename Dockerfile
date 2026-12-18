FROM php:8.2-apache
COPY . /var/www/html/
RUN chown -R www-data:www-data /var/www/html && chmod 666 /var/www/html/winners.json
EXPOSE 80
