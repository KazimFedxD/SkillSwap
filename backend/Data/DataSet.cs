using System.Collections;
using System.Text.Json;
using System.Text.Json.Serialization;
using SkillSwap.Models;

namespace SkillSwap.Data;

public class DataSet<T> : IEnumerable<T> where T : IEntity
{
    private readonly string _filePath;
    private readonly List<T> _items;
    private int _nextId = 1; // Instance field to keep track of the next available Id
    public int Count => _items.Count;

    private static readonly JsonSerializerOptions _jsonOptions = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        ReferenceHandler = ReferenceHandler.IgnoreCycles,
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() } // Saves Enum values as strings instead of numbers
    };

    public DataSet(string filePath)
    {
        _filePath = filePath;
        _items = LoadFromFile();
        foreach (T item in _items)
            item.Validate();
        _nextId = _items.Count > 0 ? _items.Max(i => i.Id) + 1 : 1;
    }

    private List<T> LoadFromFile()
    {
        if (!File.Exists(_filePath))
            return new List<T>();


        var json = File.ReadAllText(_filePath);
        return JsonSerializer.Deserialize<List<T>>(json, _jsonOptions) ?? new List<T>();
    }

    public void Save()
    {
        string? directory = Path.GetDirectoryName(_filePath);
        if (!string.IsNullOrEmpty(directory) && !Directory.Exists(directory))
            Directory.CreateDirectory(directory);
        string tmpPath = _filePath + ".tmp";
        var json = JsonSerializer.Serialize(_items, _jsonOptions);
        File.WriteAllText(tmpPath, json);
        if (File.Exists(_filePath))
        {
        File.Move(_filePath, _filePath + ".bak", true);
        }
        File.Move(tmpPath, _filePath, true);
    }

    public void Add(T item)
    {
        if (item.Id <= 0)
            item.Id = _nextId++;
        else if (item.Id >= _nextId)
            _nextId = item.Id + 1;

        if (_items.Any(i => i.Id == item.Id))
            throw new InvalidOperationException($"An item with Id {item.Id} already exists.");

        item.Validate();
        _items.Add(item);
    }

    public void Update(T item)
    {
        var existingItem = _items.FirstOrDefault(i => i.Id == item.Id) ?? throw new InvalidOperationException($"No item with Id {item.Id} exists.");
        item.Validate();
        int index = _items.IndexOf(existingItem);
        _items[index] = item;
    }

    public bool Remove(int id)
    {
        var item = _items.FirstOrDefault(i => i.Id == id);
        if (item == null)
            return false;

        _items.Remove(item);
        return true;
    }

    public IEnumerator<T> GetEnumerator() => _items.GetEnumerator();
    IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();

}
