#include <iostream>
#include <fstream>
#include <vector>
#include <string>
#include <cstdlib>
#include "httplib.h"
#include "json.hpp"

using namespace std;
using json = nlohmann::json;

const string FILE_NAME = "contacts.json";

struct Contact {
    int id;
    string name;
    string email;
    string phone;
    bool favorite;
};

vector<Contact> contacts;
int nextId = 1;

// Save contacts to JSON file
void saveContacts() {
    json data = json::array();

    for (const auto& c : contacts) {
        data.push_back({
            {"id", c.id},
            {"name", c.name},
            {"email", c.email},
            {"phone", c.phone},
            {"favorite", c.favorite}
        });
    }

    ofstream file(FILE_NAME);
    file << data.dump(4);
}

// Load contacts from JSON file
void loadContacts() {
    ifstream file(FILE_NAME);

    if (!file.is_open()) return;

    try {
        json data;
        file >> data;

        for (const auto& item : data) {
            Contact c;

            c.id = item.at("id").get<int>();
            c.name = item.at("name").get<string>();
            c.email = item.at("email").get<string>();
            c.phone = item.at("phone").get<string>();
            c.favorite = item.value("favorite", false);

            contacts.push_back(c);

            if (c.id >= nextId) {
                nextId = c.id + 1;
            }
        }
    }
    catch (...) {
        cerr << "Error loading contacts.json" << endl;
    }
}

// Convert contact to JSON
json contactToJson(const Contact& c) {
    return {
        {"id", c.id},
        {"name", c.name},
        {"email", c.email},
        {"phone", c.phone},
        {"favorite", c.favorite}
    };
}

int main() {

    loadContacts();

    httplib::Server server;

    // CORS
    server.set_default_headers({
        {"Access-Control-Allow-Origin", "*"},
        {"Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS"},
        {"Access-Control-Allow-Headers", "Content-Type"}
    });

    server.Options(R"(.*)", [](const httplib::Request& req,
                                httplib::Response& res) {
        res.status = 204;
    });

    // HOME
    server.Get("/", [](const httplib::Request& req,
                       httplib::Response& res) {
        res.set_content(
            "ContactHub C++ Backend is Running!",
            "text/plain"
        );
    });

    // GET ALL CONTACTS
    server.Get("/api/contacts", [](const httplib::Request& req,
                                   httplib::Response& res) {

        json result = json::array();

        for (const auto& c : contacts) {
            result.push_back(contactToJson(c));
        }

        res.set_content(result.dump(4), "application/json");
    });

    // ADD CONTACT
    server.Post("/api/contacts", [](const httplib::Request& req,
                                    httplib::Response& res) {
        try {
            json body = json::parse(req.body);

            Contact c;

            c.id = nextId++;
            c.name = body.at("name").get<string>();
            c.email = body.at("email").get<string>();
            c.phone = body.at("phone").get<string>();
            c.favorite = body.value("favorite", false);

            if (c.name.empty() || c.email.empty() || c.phone.empty()) {
                res.status = 400;
                res.set_content(
                    R"({"error":"All fields are required"})",
                    "application/json"
                );
                return;
            }

            contacts.push_back(c);
            saveContacts();

            res.status = 201;
            res.set_content(contactToJson(c).dump(), "application/json");
        }
        catch (...) {
            res.status = 400;
            res.set_content(
                R"({"error":"Invalid contact data"})",
                "application/json"
            );
        }
    });

    // UPDATE CONTACT
    server.Put(R"(/api/contacts/(\d+))",
        [](const httplib::Request& req, httplib::Response& res) {

        try {
            int id = stoi(req.matches[1]);

            json body = json::parse(req.body);

            for (auto& c : contacts) {
                if (c.id == id) {

                    if (body.contains("name"))
                        c.name = body["name"].get<string>();

                    if (body.contains("email"))
                        c.email = body["email"].get<string>();

                    if (body.contains("phone"))
                        c.phone = body["phone"].get<string>();

                    if (body.contains("favorite"))
                        c.favorite = body["favorite"].get<bool>();

                    saveContacts();

                    res.set_content(
                        contactToJson(c).dump(),
                        "application/json"
                    );
                    return;
                }
            }

            res.status = 404;
            res.set_content(
                R"({"error":"Contact not found"})",
                "application/json"
            );
        }
        catch (...) {
            res.status = 400;
            res.set_content(
                R"({"error":"Invalid update data"})",
                "application/json"
            );
        }
    });

    // DELETE CONTACT
    server.Delete(R"(/api/contacts/(\d+))",
        [](const httplib::Request& req, httplib::Response& res) {

        int id = stoi(req.matches[1]);

        for (auto it = contacts.begin(); it != contacts.end(); ++it) {
            if (it->id == id) {

                contacts.erase(it);
                saveContacts();

                res.set_content(
                    R"({"message":"Contact deleted successfully"})",
                    "application/json"
                );
                return;
            }
        }

        res.status = 404;
        res.set_content(
            R"({"error":"Contact not found"})",
            "application/json"
        );
    });

    cout << "====================================" << endl;
    cout << "       CONTACTHUB BACKEND           " << endl;
    cout << "====================================" << endl;
    cout << "Server: http://localhost:8080" << endl;
    cout << "API:    http://localhost:8080/api/contacts" << endl;
    cout << "Backend is running..." << endl;

    int port = 8080;

if (getenv("PORT")) {
    port = stoi(getenv("PORT"));
}

server.listen("0.0.0.0", port);

    return 0;
}
